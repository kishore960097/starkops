import { apiClient } from './client';
import type { Incident, IncidentSeverity, IncidentStatus, RootCauseNotes } from '../types/incident';

export async function listIncidentsApi(params?: { status?: string; severity?: string }) {
  const res = await apiClient.get<{ success: true; data: { incidents: Incident[] } }>(
    '/incidents',
    { params }
  );
  return res.data.data.incidents;
}

export async function getIncidentDetailApi(id: string) {
  const res = await apiClient.get<{ success: true; data: { incident: Incident } }>(
    `/incidents/${id}`
  );
  return res.data.data.incident;
}

export async function createIncidentApi(payload: {
  serviceId?: string;
  serviceName?: string;
  title: string;
  description?: string;
  severity?: IncidentSeverity;
}) {
  const res = await apiClient.post<{ success: true; data: { incident: Incident } }>(
    '/incidents',
    payload
  );
  return res.data.data.incident;
}

export async function updateIncidentApi(
  id: string,
  payload: Partial<{
    status: IncidentStatus;
    severity: IncidentSeverity;
    assigneeId: string | null;
    assigneeName: string;
    rootCause: Partial<RootCauseNotes>;
  }>
) {
  const res = await apiClient.patch<{ success: true; data: { incident: Incident } }>(
    `/incidents/${id}`,
    payload
  );
  return res.data.data.incident;
}
