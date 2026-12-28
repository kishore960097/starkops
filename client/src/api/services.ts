import { apiClient } from './client';
import type {
  HealthCheckRecord,
  MonitoredService,
  ServiceDependencyRef,
  TestUrlResult,
} from '../types/service';
import type { Incident } from '../types/incident';

export interface MonitorState {
  masterPaused: boolean;
  active: boolean;
}

export async function listServicesApi(params?: { status?: string; search?: string }) {
  const res = await apiClient.get<{
    success: true;
    data: { services: MonitoredService[]; monitor: MonitorState };
  }>('/services', { params });
  return res.data.data;
}

export async function getServiceDetailApi(id: string) {
  const res = await apiClient.get<{
    success: true;
    data: {
      service: MonitoredService;
      checks: HealthCheckRecord[];
      incidents: Incident[];
      dependents: ServiceDependencyRef[];
    };
  }>(`/services/${id}`);
  return res.data.data;
}

export async function testServiceUrlApi(payload: {
  url: string;
  method?: 'GET' | 'HEAD';
  timeoutMs?: number;
}) {
  const res = await apiClient.post<{ success: true; data: TestUrlResult }>(
    '/services/test-url',
    payload
  );
  return res.data.data;
}

export async function createServiceApi(payload: {
  name: string;
  url: string;
  method?: 'GET' | 'HEAD';
  intervalSeconds?: number;
  timeoutMs?: number;
  latencyThresholdMs?: number;
  dependencies?: string[];
  group?: string;
}) {
  const res = await apiClient.post<{ success: true; data: { service: MonitoredService } }>(
    '/services',
    payload
  );
  return res.data.data.service;
}

export async function updateServiceApi(
  id: string,
  payload: Partial<{
    name: string;
    url: string;
    method: 'GET' | 'HEAD';
    intervalSeconds: number;
    timeoutMs: number;
    latencyThresholdMs: number;
    dependencies: string[];
    group: string;
    isPaused: boolean;
  }>
) {
  const res = await apiClient.patch<{ success: true; data: { service: MonitoredService } }>(
    `/services/${id}`,
    payload
  );
  return res.data.data.service;
}

export async function deleteServiceApi(id: string) {
  const res = await apiClient.delete<{ success: true; data: { deletedId: string } }>(
    `/services/${id}`
  );
  return res.data.data;
}

export async function checkServiceNowApi(id: string) {
  const res = await apiClient.post<{ success: true; data: { service: MonitoredService } }>(
    `/services/${id}/check`
  );
  return res.data.data.service;
}

export async function toggleMasterMonitorApi(paused: boolean) {
  const res = await apiClient.post<{ success: true; data: MonitorState }>(
    '/services/monitor/toggle',
    { paused }
  );
  return res.data.data;
}
