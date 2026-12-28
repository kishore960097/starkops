import mongoose from 'mongoose';
import { Service } from '../models/service.model.js';
import { HealthCheck } from '../models/healthCheck.model.js';
import { Incident } from '../models/incident.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { AppError } from '../utils/appError.js';
import { assertSafeTargetUrl } from '../monitor/ssrfGuard.js';
import { checkUrlHealth } from '../monitor/healthChecker.js';
import { checkSingleServiceNow } from '../monitor/scheduler.js';
import { emitEvent } from '../sockets/socketServer.js';
import { SOCKET_EVENTS } from '../sockets/events.js';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `svc-${Date.now()}`;
}

export async function listServices(filters?: { status?: string; search?: string }) {
  const query: Record<string, unknown> = {};
  if (filters?.status && filters.status !== 'all') {
    if (filters.status === 'paused') {
      query.isPaused = true;
    } else {
      query.status = filters.status;
    }
  }
  if (filters?.search) {
    query.$or = [
      { name: { $regex: filters.search, $options: 'i' } },
      { url: { $regex: filters.search, $options: 'i' } },
    ];
  }

  return Service.find(query)
    .populate('dependencies', 'name slug status lastLatencyMs')
    .sort({ createdAt: 1 })
    .lean();
}

export async function getServiceDetail(idOrSlug: string) {
  const filter = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const service = await Service.findOne(filter)
    .populate('dependencies', 'name slug status lastLatencyMs url')
    .lean();

  if (!service) {
    throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
  }

  const [checks, incidents, dependents] = await Promise.all([
    HealthCheck.find({ serviceId: service._id })
      .sort({ checkedAt: -1 })
      .limit(48)
      .lean(),
    Incident.find({ serviceId: service._id })
      .sort({ startedAt: -1 })
      .limit(10)
      .lean(),
    Service.find({ dependencies: service._id })
      .select('name slug status lastLatencyMs url')
      .lean(),
  ]);

  return {
    service,
    checks: checks.reverse(),
    incidents,
    dependents,
  };
}

export async function testTargetUrl(url: string, method: 'GET' | 'HEAD' = 'GET', timeoutMs = 10000) {
  await assertSafeTargetUrl(url);
  return checkUrlHealth(url, method, timeoutMs);
}

export async function createService(
  input: {
    name: string;
    url: string;
    method?: 'GET' | 'HEAD';
    intervalSeconds?: number;
    timeoutMs?: number;
    latencyThresholdMs?: number;
    dependencies?: string[];
    group?: string;
  },
  actor: { id: string; name: string }
) {
  await assertSafeTargetUrl(input.url);

  let slug = slugify(input.name);
  const existingSlug = await Service.findOne({ slug });
  if (existingSlug) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }

  const depIds = (input.dependencies ?? []).filter((id) => mongoose.isValidObjectId(id));

  const service = await Service.create({
    name: input.name,
    slug,
    url: input.url,
    method: input.method ?? 'GET',
    intervalSeconds: input.intervalSeconds ?? 30,
    timeoutMs: input.timeoutMs ?? 10000,
    latencyThresholdMs: input.latencyThresholdMs ?? 800,
    dependencies: depIds,
    group: input.group ?? 'Core Platform',
    createdBy: mongoose.isValidObjectId(actor.id) ? actor.id : null,
  });

  await ActivityLog.create({
    actorId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
    actorName: actor.name,
    action: `Connected service ${service.name}`,
    target: service.url,
    targetType: 'service',
  });

  // Trigger an initial probe immediately (best-effort)
  await checkSingleServiceNow(String(service._id));
  const refreshed = await Service.findById(service._id)
    .populate('dependencies', 'name slug status lastLatencyMs')
    .lean();

  emitEvent(SOCKET_EVENTS.SERVICE_CREATED, refreshed);
  return refreshed;
}

export async function updateService(
  id: string,
  updates: {
    name?: string;
    url?: string;
    method?: 'GET' | 'HEAD';
    intervalSeconds?: number;
    timeoutMs?: number;
    latencyThresholdMs?: number;
    dependencies?: string[];
    group?: string;
    isPaused?: boolean;
  },
  actor: { id: string; name: string }
) {
  if (updates.url) {
    await assertSafeTargetUrl(updates.url);
  }

  const existing = await Service.findById(id);
  if (!existing) {
    throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
  }

  if (updates.name !== undefined) existing.name = updates.name;
  if (updates.url !== undefined) existing.url = updates.url;
  if (updates.method !== undefined) existing.method = updates.method;
  if (updates.intervalSeconds !== undefined) existing.intervalSeconds = updates.intervalSeconds;
  if (updates.timeoutMs !== undefined) existing.timeoutMs = updates.timeoutMs;
  if (updates.latencyThresholdMs !== undefined) existing.latencyThresholdMs = updates.latencyThresholdMs;
  if (updates.group !== undefined) existing.group = updates.group;
  if (updates.dependencies !== undefined) {
    existing.dependencies = updates.dependencies
      .filter((d) => mongoose.isValidObjectId(d) && d !== id)
      .map((d) => new mongoose.Types.ObjectId(d));
  }
  if (updates.isPaused !== undefined) {
    existing.isPaused = updates.isPaused;
    existing.status = updates.isPaused ? 'paused' : existing.lastError ? 'down' : 'healthy';
  }

  await existing.save();

  await ActivityLog.create({
    actorId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
    actorName: actor.name,
    action: updates.isPaused !== undefined ? `${updates.isPaused ? 'Paused' : 'Resumed'} monitoring` : 'Updated service config',
    target: existing.name,
    targetType: 'service',
  });

  const populated = await Service.findById(existing._id)
    .populate('dependencies', 'name slug status lastLatencyMs')
    .lean();

  emitEvent(SOCKET_EVENTS.SERVICE_UPDATED, populated);
  return populated;
}

export async function deleteService(id: string, actor: { id: string; name: string }) {
  const deleted = await Service.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
  }

  await Promise.all([
    HealthCheck.deleteMany({ serviceId: deleted._id }),
    Service.updateMany({ dependencies: deleted._id }, { $pull: { dependencies: deleted._id } }),
    ActivityLog.create({
      actorId: mongoose.isValidObjectId(actor.id) ? actor.id : null,
      actorName: actor.name,
      action: 'Removed service monitor',
      target: deleted.name,
      targetType: 'service',
    }),
  ]);

  emitEvent(SOCKET_EVENTS.SERVICE_DELETED, { id: String(deleted._id) });
  return { deletedId: String(deleted._id) };
}
