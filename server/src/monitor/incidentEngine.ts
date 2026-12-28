import { Service, type IService } from '../models/service.model.js';
import { HealthCheck } from '../models/healthCheck.model.js';
import { Incident } from '../models/incident.model.js';
import { Alert } from '../models/alert.model.js';
import { User } from '../models/user.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { generateIncidentCode } from '../utils/incidentCode.js';
import { handleHealthyCheck } from './recoveryDetector.js';
import type { HealthCheckOutcome } from './healthChecker.js';
import { emitEvent } from '../sockets/socketServer.js';
import { SOCKET_EVENTS } from '../sockets/events.js';

export async function processCheckOutcome(
  service: IService,
  outcome: HealthCheckOutcome
): Promise<void> {
  if (service.isPaused) return;

  const checkStatus = !outcome.isUp
    ? 'down'
    : outcome.latencyMs > service.latencyThresholdMs
      ? 'degraded'
      : 'healthy';

  await HealthCheck.create({
    serviceId: service._id,
    isUp: outcome.isUp,
    status: checkStatus,
    statusCode: outcome.statusCode,
    latencyMs: outcome.latencyMs,
    errorMessage: outcome.errorMessage,
    checkedAt: outcome.checkedAt,
  });

  if (outcome.isUp) {
    await handleHealthyCheck(service, outcome);
  } else {
    const prevStatus = service.status;
    service.consecutiveFailures += 1;
    service.consecutiveSuccesses = 0;
    service.lastStatusCode = outcome.statusCode;
    service.lastLatencyMs = outcome.latencyMs;
    service.lastError = outcome.errorMessage;
    service.lastCheckedAt = outcome.checkedAt;

    if (service.consecutiveFailures === 1) {
      service.status = 'degraded';
      if (prevStatus === 'healthy') {
        const warnAlert = await Alert.create({
          serviceId: service._id,
          serviceName: service.name,
          severity: 'warning',
          title: `${service.name} probe warning`,
          message: outcome.errorMessage || `HTTP ${outcome.statusCode ?? 'ERR'}`,
          isRead: false,
          createdAt: outcome.checkedAt,
        });
        emitEvent(SOCKET_EVENTS.ALERT_NEW, warnAlert.toJSON());
      }
    } else if (service.consecutiveFailures >= 2) {
      service.status = 'down';

      // Deduplicate: do not create a new incident if one is already open/investigating/identified
      const existingIncident = await Incident.findOne({
        serviceId: service._id,
        status: { $ne: 'resolved' },
      });

      if (!existingIncident) {
        const code = await generateIncidentCode();
        const defaultAssignee = await User.findOne({ role: { $in: ['admin', 'devops'] } })
          .sort({ createdAt: 1 })
          .lean();

        const downstream = await Service.find({ dependencies: service._id })
          .select('_id')
          .lean();

        const now = outcome.checkedAt;
        const incident = await Incident.create({
          code,
          serviceId: service._id,
          serviceName: service.name,
          title: `${service.name} is unavailable`,
          description: `${outcome.errorMessage || `HTTP ${outcome.statusCode ?? 500} failure`} impacting dependent workflows.`,
          severity: 'critical',
          status: 'open',
          assigneeId: defaultAssignee?._id ?? null,
          assigneeName: defaultAssignee?.name ?? 'Kishore',
          correlatedServiceIds: downstream.map((d) => d._id),
          timeline: [
            {
              stage: 'detected',
              label: 'Failure Detected',
              detail: outcome.errorMessage || `HTTP ${outcome.statusCode ?? 500} returned`,
              actor: 'Health Monitor',
              timestamp: now,
            },
            {
              stage: 'alerted',
              label: 'Alert Dispatched',
              detail: `Critical notification routed to ${defaultAssignee?.name ?? 'On-Call'}`,
              actor: 'Alert Engine',
              timestamp: now,
            },
            {
              stage: 'created',
              label: `Incident ${code} Created`,
              detail: 'Triggered after 2 consecutive probe failures',
              actor: 'Incident Engine',
              timestamp: now,
            },
          ],
          startedAt: now,
        });

        const critAlert = await Alert.create({
          serviceId: service._id,
          serviceName: service.name,
          incidentId: incident._id,
          incidentCode: code,
          severity: 'critical',
          title: `${service.name} is unavailable`,
          message: `${outcome.errorMessage || `HTTP ${outcome.statusCode ?? 500}`} · Linked to ${code}`,
          isRead: false,
          createdAt: now,
        });

        await ActivityLog.create({
          actorName: 'System',
          action: `Opened critical incident ${code}`,
          target: service.name,
          targetType: 'incident',
          createdAt: now,
        });

        emitEvent(SOCKET_EVENTS.INCIDENT_CREATED, incident.toJSON());
        emitEvent(SOCKET_EVENTS.ALERT_NEW, critAlert.toJSON());
      }
    }
  }

  // Recompute 24H uptime percentage
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentChecks = await HealthCheck.find({
    serviceId: service._id,
    checkedAt: { $gte: since24h },
  })
    .select('isUp')
    .lean();

  if (recentChecks.length > 0) {
    const upCount = recentChecks.filter((c) => c.isUp).length;
    service.uptime24h = Number(((upCount / recentChecks.length) * 100).toFixed(2));
  }

  await service.save();

  emitEvent(SOCKET_EVENTS.HEALTH_CHECKED, {
    serviceId: String(service._id),
    name: service.name,
    status: service.status,
    statusCode: service.lastStatusCode,
    latencyMs: service.lastLatencyMs,
    errorMessage: service.lastError,
    consecutiveSuccesses: service.consecutiveSuccesses,
    consecutiveFailures: service.consecutiveFailures,
    uptime24h: service.uptime24h,
    checkedAt: outcome.checkedAt.toISOString(),
  });
  emitEvent(SOCKET_EVENTS.SERVICE_UPDATED, service.toJSON());
}
