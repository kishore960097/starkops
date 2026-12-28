import type { ServiceDependencyRef } from './service';

export type IncidentSeverity = 'critical' | 'warning' | 'info';
export type IncidentStatus = 'open' | 'working' | 'investigating' | 'identified' | 'resolved';

export interface IncidentTimelineEvent {
  stage: string;
  label: string;
  detail: string;
  actor: string;
  timestamp: string;
}

export interface RootCauseNotes {
  problem: string;
  cause: string;
  fix: string;
  prevention: string;
}

export interface Incident {
  _id: string;
  code: string;
  serviceId: ServiceDependencyRef | string | null;
  serviceName: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  assigneeId: string | null;
  assigneeName: string;
  correlatedServiceIds: ServiceDependencyRef[] | string[];
  rootCause: RootCauseNotes;
  timeline: IncidentTimelineEvent[];
  startedAt: string;
  resolvedAt: string | null;
  downtimeSeconds: number;
  autoResolved: boolean;
}
