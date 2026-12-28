import { apiClient } from './client';
import type { AlertItem } from '../types/alert';

export async function listAlertsApi(params?: { severity?: string; unread?: boolean }) {
  const res = await apiClient.get<{
    success: true;
    data: { alerts: AlertItem[]; unreadCount: number };
  }>('/alerts', { params });
  return res.data.data;
}

export async function markAlertReadApi(id: string) {
  const res = await apiClient.patch<{ success: true; data: { alert: AlertItem } }>(
    `/alerts/${id}/read`
  );
  return res.data.data.alert;
}

export async function markAllAlertsReadApi() {
  const res = await apiClient.patch<{ success: true; data: { unreadCount: number } }>(
    '/alerts/read-all'
  );
  return res.data.data;
}
