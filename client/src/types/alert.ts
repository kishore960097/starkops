export type AlertSeverity = 'critical' | 'warning' | 'recovered';

export interface AlertItem {
  _id: string;
  serviceId: string | null;
  serviceName: string;
  incidentId: string | null;
  incidentCode: string | null;
  severity: AlertSeverity;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLogItem {
  _id: string;
  actorId: string | null;
  actorName: string;
  action: string;
  target: string;
  targetType: 'service' | 'incident' | 'alert' | 'user' | 'system';
  createdAt: string;
}
