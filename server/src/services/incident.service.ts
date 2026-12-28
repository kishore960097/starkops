import mongoose from 'mongoose';
import { Incident, type IncidentStatus } from '../models/incident.model.js';
import { Service } from '../models/service.model.js';
import { Alert } from '../models/alert.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { AppError } from '../utils/appError.js';
import { generateIncidentCode } from '../utils/incidentCode.js';
import { emitEvent } from '../sockets/socketServer.js';
import { SOCKET_EVENTS } from '../sockets/events.js';

export async function listIncidents(filters?: { status?: string; severity?: string }) {
  const query: Record<string, unknown> = {};
  if (filters?.status && filters.status !== 'all') {
    query.status = filters.status;
  }
  if (filters?.severity && filters.severity !== 'all') {
    query.severity = filters.severity;
  }

  return Incident.find(query)
    .populate('serviceId', 'name slug status url lastLatencyMs')
    .populate('correlatedServiceIds', 'name slug status lastLatencyMs')
    .sort({ startedAt: -1 })
    .lean();
}

export async function getIncidentById(idOrCode: string) {
  const filter = mongoose.isValidObjectId(idOrCode)
    ? { _id: idOrCode }
    : { code: idOrCode.toUpperCase() };

  const incident = await Incident.findOne(filter)
    .populate('serviceId', 'name slug status url lastLatencyMs consecutiveSuccesses')
    .populate('correlatedServiceIds', 'name slug status lastLatencyMs')
    .lean();

  if (!incident) {
    throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
  }

  return incident;
}

export async function createIncident(
  input: {
    serviceId?: string;
    serviceName?: string;
    title: string;
    description?: string;
    severity?: 'critical' | 'warning' | 'info';
  },
  actor: { id: string; name: string }
) {
  let service = null;
  if (input.serviceId && mongoose.isValidObjectId(input.serviceId)) {
    service = await Service.findById(input.serviceId);
  }

  const serviceName = service?.name || input.serviceName || 'Platform Service';
  const code = await generateIncidentCode();
  const now = new Date();

  const incident = await Incident.create({
    code,
    serviceId: service?._id ?? null,
    serviceName,
    title: input.title,
    description: input.description ?? '',
    severity: input.severity ?? 'critical',
    status: 'open',
    assigneeId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
    assigneeName: actor.name,
    timeline: [
      {
        stage: 'created',
        label: `Incident ${code} Created`,
        detail: input.title,
        actor: actor.name,
        timestamp: now,
      },
    ],
    startedAt: now,
  });

  const alert = await Alert.create({
    serviceId: service?._id ?? null,
    serviceName,
    incidentId: incident._id,
    incidentCode: code,
    severity: input.severity === 'warning' ? 'warning' : 'critical',
    title: input.title,
    message: `Manual incident ${code} opened by ${actor.name}`,
    isRead: false,
    createdAt: now,
  });

  await ActivityLog.create({
    actorId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
    actorName: actor.name,
    action: `Opened incident ${code}`,
    target: serviceName,
    targetType: 'incident',
  });

  emitEvent(SOCKET_EVENTS.INCIDENT_CREATED, incident.toJSON());
  emitEvent(SOCKET_EVENTS.ALERT_NEW, alert.toJSON());

  return incident.toJSON();
}

export async function updateIncident(
  idOrCode: string,
  updates: {
    status?: IncidentStatus;
    severity?: 'critical' | 'warning' | 'info';
    assigneeId?: string | null;
    assigneeName?: string;
    rootCause?: {
      problem?: string;
      cause?: string;
      fix?: string;
      prevention?: string;
    };
  },
  actor: { id: string; name: string }
) {
  const filter = mongoose.isValidObjectId(idOrCode)
    ? { _id: idOrCode }
    : { code: idOrCode.toUpperCase() };

  const incident = await Incident.findOne(filter);
  if (!incident) {
    throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
  }

  const now = new Date();

  if (updates.status && updates.status !== incident.status) {
    incident.status = updates.status;
    if (updates.status === 'resolved') {
      incident.resolvedAt = now;
      incident.downtimeSeconds = Math.max(
        1,
        Math.round((now.getTime() - incident.startedAt.getTime()) / 1000)
      );
    } else {
      incident.resolvedAt = null;
    }

    const stageLabelMap: Record<IncidentStatus, string> = {
      open: 'Open',
      working: 'Working',
      investigating: 'Working',
      identified: 'Identified',
      resolved: 'Fixed',
    };

    incident.timeline.push({
      stage: updates.status,
      label: stageLabelMap[updates.status],
      detail: `Status updated to ${updates.status} by ${actor.name}`,
      actor: actor.name,
      timestamp: now,
    });

    await ActivityLog.create({
      actorId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
      actorName: actor.name,
      action: `Updated ${incident.code} status to ${updates.status}`,
      target: incident.serviceName,
      targetType: 'incident',
    });
  }

  if (updates.severity) {
    incident.severity = updates.severity;
  }

  if (updates.assigneeName !== undefined) {
    incident.assigneeName = updates.assigneeName;
    incident.assigneeId =
      updates.assigneeId && mongoose.isValidObjectId(updates.assigneeId)
        ? new mongoose.Types.ObjectId(updates.assigneeId)
        : null;

    incident.timeline.push({
      stage: 'assigned',
      label: `Assigned to ${updates.assigneeName}`,
      detail: `Responder updated by ${actor.name}`,
      actor: actor.name,
      timestamp: now,
    });

    await ActivityLog.create({
      actorId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
      actorName: actor.name,
      action: `Assigned incident ${incident.code} to ${updates.assigneeName}`,
      target: incident.serviceName,
      targetType: 'incident',
    });
  }

  if (updates.rootCause) {
    incident.rootCause = {
      problem: updates.rootCause.problem ?? incident.rootCause.problem,
      cause: updates.rootCause.cause ?? incident.rootCause.cause,
      fix: updates.rootCause.fix ?? incident.rootCause.fix,
      prevention: updates.rootCause.prevention ?? incident.rootCause.prevention,
    };

    await ActivityLog.create({
      actorId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
      actorName: actor.name,
      action: `Updated root cause notes for ${incident.code}`,
      target: incident.serviceName,
      targetType: 'incident',
    });
  }

  await incident.save();

  const populated = await Incident.findById(incident._id)
    .populate('serviceId', 'name slug status url lastLatencyMs consecutiveSuccesses')
    .populate('correlatedServiceIds', 'name slug status lastLatencyMs')
    .lean();

  emitEvent(
    incident.status === 'resolved' ? SOCKET_EVENTS.INCIDENT_RESOLVED : SOCKET_EVENTS.INCIDENT_UPDATED,
    populated
  );

  return populated;
}
