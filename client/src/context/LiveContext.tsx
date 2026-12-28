import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getSocket, disconnectSocket } from '../api/socket';
import { listIncidentsApi } from '../api/incidents';
import { listAlertsApi } from '../api/alerts';
import { listServicesApi } from '../api/services';
import { useAuth } from './AuthContext';
import type { Incident } from '../types/incident';
import type { AlertItem } from '../types/alert';
import type { MonitoredService } from '../types/service';

interface ToastMessage {
  id: number;
  text: string;
  tone?: 'info' | 'success' | 'warning' | 'error';
}

export type CheckFrequencyOption = 30 | 60 | 300;

interface LiveContextValue {
  socketConnected: boolean;
  services: MonitoredService[];
  activeIncidents: Incident[];
  alerts: AlertItem[];
  unreadAlertsCount: number;
  masterPaused: boolean;
  checkFrequency: CheckFrequencyOption;
  setCheckFrequency: (freq: CheckFrequencyOption) => void;
  addAppOpen: boolean;
  setAddAppOpen: (open: boolean) => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  refreshAll: () => Promise<void>;
}

const LiveContext = createContext<LiveContextValue | undefined>(undefined);

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [socketConnected, setSocketConnected] = useState(false);
  const [services, setServices] = useState<MonitoredService[]>([]);
  const [activeIncidents, setActiveIncidents] = useState<Incident[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);
  const [masterPaused, setMasterPaused] = useState(false);
  const [checkFrequency, setCheckFrequency] = useState<CheckFrequencyOption>(30);
  const [addAppOpen, setAddAppOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    if (!token) return;
    try {
      const [svcRes, incRes, alertRes] = await Promise.all([
        listServicesApi(),
        listIncidentsApi(),
        listAlertsApi(),
      ]);
      setServices(svcRes.services);
      setMasterPaused(svcRes.monitor.masterPaused);
      setActiveIncidents(incRes.filter((i) => i.status !== 'resolved'));
      setAlerts(alertRes.alerts);
      setUnreadAlertsCount(alertRes.unreadCount);
    } catch {
      // ignore background refresh errors
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      setSocketConnected(false);
      setServices([]);
      setActiveIncidents([]);
      setAlerts([]);
      setUnreadAlertsCount(0);
      setMasterPaused(false);
      setAddAppOpen(false);
      setToast(null);
      return;
    }

    void refreshAll();
    const socket = getSocket();

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    const onServiceUpdated = (svc: MonitoredService) => {
      setServices((prev) => {
        const exists = prev.some((s) => s._id === svc._id);
        return exists ? prev.map((s) => (s._id === svc._id ? svc : s)) : [...prev, svc];
      });
    };

    const onServiceCreated = (svc: MonitoredService) => {
      setServices((prev) => (prev.some((s) => s._id === svc._id) ? prev : [...prev, svc]));
    };

    const onServiceDeleted = ({ id }: { id: string }) => {
      setServices((prev) => prev.filter((s) => s._id !== id));
    };

    const onIncidentCreated = (inc: Incident) => {
      setActiveIncidents((prev) => [inc, ...prev.filter((i) => i._id !== inc._id)]);
      showToast(`Issue ${inc.code}: ${inc.title}`, 'error');
    };

    const onIncidentUpdated = (inc: Incident) => {
      setActiveIncidents((prev) =>
        inc.status === 'resolved'
          ? prev.filter((i) => i._id !== inc._id)
          : prev.map((i) => (i._id === inc._id ? inc : i))
      );
    };

    const onIncidentResolved = (inc: Incident) => {
      setActiveIncidents((prev) => prev.filter((i) => i._id !== inc._id));
      showToast(`${inc.serviceName} is back online — ${inc.code} fixed`, 'success');
    };

    const onAlertNew = (alert: AlertItem) => {
      setAlerts((prev) => [alert, ...prev.filter((a) => a._id !== alert._id)]);
      if (!alert.isRead) {
        setUnreadAlertsCount((c) => c + 1);
      }
    };

    const onMonitorState = (state: { masterPaused: boolean }) => {
      setMasterPaused(state.masterPaused);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('service:updated', onServiceUpdated);
    socket.on('service:created', onServiceCreated);
    socket.on('service:deleted', onServiceDeleted);
    socket.on('incident:created', onIncidentCreated);
    socket.on('incident:updated', onIncidentUpdated);
    socket.on('incident:resolved', onIncidentResolved);
    socket.on('alert:new', onAlertNew);
    socket.on('monitor:state', onMonitorState);

    if (socket.connected) setSocketConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('service:updated', onServiceUpdated);
      socket.off('service:created', onServiceCreated);
      socket.off('service:deleted', onServiceDeleted);
      socket.off('incident:created', onIncidentCreated);
      socket.off('incident:updated', onIncidentUpdated);
      socket.off('incident:resolved', onIncidentResolved);
      socket.off('alert:new', onAlertNew);
      socket.off('monitor:state', onMonitorState);
    };
  }, [token, refreshAll, showToast]);

  return (
    <LiveContext.Provider
      value={{
        socketConnected,
        services,
        activeIncidents,
        alerts,
        unreadAlertsCount,
        masterPaused,
        checkFrequency,
        setCheckFrequency,
        addAppOpen,
        setAddAppOpen,
        toast,
        showToast,
        refreshAll,
      }}
    >
      {children}
    </LiveContext.Provider>
  );
}

export function useLive() {
  const ctx = useContext(LiveContext);
  if (!ctx) throw new Error('useLive must be used inside LiveProvider');
  return ctx;
}
