import { Incident } from '../models/incident.model.js';
import { Alert } from '../models/alert.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import type { IService } from '../models/service.model.js';
import type { HealthCheckOutcome } from './healthChecker.js';
import { emitEvent } from '../sockets/socketServer.js';
import { SOCKET_EVENTS } from '../sockets/events.js';

export async function handleHealthyCheck(
  service: IService,
  outcome: HealthCheckOutcome
): Promise<void> {
  const prevStatus = service.status;
  const hadActiveIncident = await Incident.findOne({
    serviceId: service._id,
    status: { $ne: 'resolved' },
  });

  service.consecutiveFailures = 0;
  service.consecutiveSuccesses += 1;
  service.lastStatusCode = outcome.statusCode;
  service.lastLatencyMs = outcome.latencyMs;
  service.lastError = null;
  service.lastCheckedAt = outcome.checkedAt;

  const isLatencyDegraded = outcome.latencyMs > service.latencyThresholdMs;

  if (prevStatus === 'down' || hadActiveIncident) {
    // Require 2 consecutive 2xx responses before auto-recovering
    if (service.consecutiveSuccesses >= 2) {
      service.status = isLatencyDegraded ? 'degraded' : 'healthy';

      if (hadActiveIncident) {
        const resolvedAt = outcome.checkedAt;
        const downtimeSeconds = Math.max(
          1,
          Math.round((resolvedAt.getTime() - hadActiveIncident.startedAt.getTime()) / 1000)
        );
        hadActiveIncident.status = 'resolved';
        hadActiveIncident.resolvedAt = resolvedAt;
        hadActiveIncident.downtimeSeconds = downtimeSeconds;
        hadActiveIncident.autoResolved = true;
        hadActiveIncident.timeline.push({
          stage: 'recovered',
          label: 'Service Recovered',
          detail: `2 consecutive 2xx health probes passed (${outcome.latencyMs} ms)`,
          actor: 'Auto-Recovery Engine',
          timestamp: resolvedAt,
        });
        await hadActiveIncident.save();

        const alert = await Alert.create({
          serviceId: service._id,
          serviceName: service.name,
          incidentId: hadActiveIncident._id,
          incidentCode: hadActiveIncident.code,
          severity: 'recovered',
          title: `${service.name} recovered`,
          message: `Passed 2 consecutive health checks (${outcome.latencyMs} ms) · Downtime ${Math.max(1, Math.round(downtimeSeconds / 60))}m`,
          isRead: false,
          createdAt: resolvedAt,
        });

        await ActivityLog.create({
          actorName: 'System',
          action: `Auto-resolved incident ${hadActiveIncident.code}`,
          target: service.name,
          targetType: 'incident',
          createdAt: resolvedAt,
        });

        emitEvent(SOCKET_EVENTS.INCIDENT_RESOLVED, hadActiveIncident.toJSON());
        emitEvent(SOCKET_EVENTS.ALERT_NEW, alert.toJSON());
      }
    }
    return;
  }

  service.status = isLatencyDegraded ? 'degraded' : 'healthy';

  if (prevStatus === 'healthy' && service.status === 'degraded') {
    const alert = await Alert.create({
      serviceId: service._id,
      serviceName: service.name,
      severity: 'warning',
      title: `${service.name} latency spike`,
      message: `${outcome.latencyMs} ms · Exceeded ${service.latencyThresholdMs} ms threshold`,
      isRead: false,
      createdAt: outcome.checkedAt,
    });
    await ActivityLog.create({
      actorName: 'System',
      action: `Triggered degraded alert (${outcome.latencyMs} ms)`,
      target: service.name,
      targetType: 'alert',
      createdAt: outcome.checkedAt,
    });
    emitEvent(SOCKET_EVENTS.ALERT_NEW, alert.toJSON());
  }
}
