export const SOCKET_EVENTS = {
  HEALTH_CHECKED: 'health:checked',
  SERVICE_UPDATED: 'service:updated',
  SERVICE_CREATED: 'service:created',
  SERVICE_DELETED: 'service:deleted',
  INCIDENT_CREATED: 'incident:created',
  INCIDENT_UPDATED: 'incident:updated',
  INCIDENT_RESOLVED: 'incident:resolved',
  ALERT_NEW: 'alert:new',
  MONITOR_STATE: 'monitor:state',
} as const;
