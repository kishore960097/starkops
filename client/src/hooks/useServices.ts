import { useCallback, useState } from 'react';
import {
  checkServiceNowApi,
  createServiceApi,
  deleteServiceApi,
  listServicesApi,
  updateServiceApi,
} from '../api/services';
import { useLive } from '../context/LiveContext';
import type { MonitoredService } from '../types/service';

export function useServices() {
  const { services: liveServices, refreshAll, showToast } = useLive();
  const [loading, setLoading] = useState(false);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      await listServicesApi();
      await refreshAll();
    } finally {
      setLoading(false);
    }
  }, [refreshAll]);

  const togglePause = async (svc: MonitoredService) => {
    try {
      await updateServiceApi(svc._id, { isPaused: !svc.isPaused });
      await refreshAll();
      showToast(
        `${svc.name} monitoring ${svc.isPaused ? 'resumed' : 'paused'}`,
        svc.isPaused ? 'success' : 'warning'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update app', 'error');
    }
  };

  const checkNow = async (svcId: string) => {
    try {
      await checkServiceNowApi(svcId);
      await refreshAll();
      showToast('Health check completed', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Health check failed', 'error');
    }
  };

  const createService = async (payload: Parameters<typeof createServiceApi>[0]) => {
    const created = await createServiceApi(payload);
    await refreshAll();
    showToast(`Connected ${created.name}`, 'success');
    return created;
  };

  const updateService = async (
    id: string,
    payload: Parameters<typeof updateServiceApi>[1]
  ) => {
    const updated = await updateServiceApi(id, payload);
    await refreshAll();
    showToast(`Updated ${updated.name}`, 'success');
    return updated;
  };

  const removeService = async (id: string) => {
    await deleteServiceApi(id);
    await refreshAll();
    showToast('App deleted', 'info');
  };

  return {
    services: liveServices,
    loading,
    fetchServices,
    togglePause,
    checkNow,
    createService,
    updateService,
    removeService,
  };
}
