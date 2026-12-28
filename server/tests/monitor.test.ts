import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Service } from '../src/models/service.model.js';
import { Incident } from '../src/models/incident.model.js';
import { Alert } from '../src/models/alert.model.js';
import { HealthCheck } from '../src/models/healthCheck.model.js';
import { processCheckOutcome } from '../src/monitor/incidentEngine.js';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await Promise.all([
    Service.deleteMany({}),
    Incident.deleteMany({}),
    Alert.deleteMany({}),
    HealthCheck.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Monitoring Engine: 2-fail incident creation, dedup & 2-pass auto-recovery', () => {
  it('sets degraded on 1st failure, creates 1 incident on 2nd failure, deduplicates 3rd, and auto-resolves on 2nd 2xx pass', async () => {
    const svc = await Service.create({
      name: 'Payment API',
      slug: 'payment-api',
      url: 'https://payments.example.com/health',
      status: 'healthy',
      latencyThresholdMs: 800,
    });

    // Failure #1 -> Degraded, zero incidents yet
    await processCheckOutcome(svc, {
      isUp: false,
      statusCode: 500,
      latencyMs: 900,
      errorMessage: 'HTTP 500 Error',
      checkedAt: new Date(Date.now() - 120_000),
    });

    expect(svc.status).toBe('degraded');
    expect(svc.consecutiveFailures).toBe(1);
    expect(await Incident.countDocuments({ serviceId: svc._id })).toBe(0);

    // Failure #2 -> Down + 1 Incident created
    await processCheckOutcome(svc, {
      isUp: false,
      statusCode: 500,
      latencyMs: 1100,
      errorMessage: 'HTTP 500 Error',
      checkedAt: new Date(Date.now() - 90_000),
    });

    expect(svc.status).toBe('down');
    expect(svc.consecutiveFailures).toBe(2);
    expect(await Incident.countDocuments({ serviceId: svc._id, status: { $ne: 'resolved' } })).toBe(1);

    // Failure #3 -> Deduplicated (still only 1 active incident)
    await processCheckOutcome(svc, {
      isUp: false,
      statusCode: 503,
      latencyMs: 1200,
      errorMessage: 'HTTP 503 Service Unavailable',
      checkedAt: new Date(Date.now() - 60_000),
    });

    expect(await Incident.countDocuments({ serviceId: svc._id })).toBe(1);

    // Recovery pass #1 -> Still down until 2nd consecutive 2xx confirms stability
    await processCheckOutcome(svc, {
      isUp: true,
      statusCode: 200,
      latencyMs: 95,
      errorMessage: null,
      checkedAt: new Date(Date.now() - 30_000),
    });

    expect(svc.consecutiveSuccesses).toBe(1);
    expect(await Incident.countDocuments({ serviceId: svc._id, status: { $ne: 'resolved' } })).toBe(1);

    // Recovery pass #2 -> Auto-recovers service & resolves incident with downtimeSeconds
    await processCheckOutcome(svc, {
      isUp: true,
      statusCode: 200,
      latencyMs: 84,
      errorMessage: null,
      checkedAt: new Date(),
    });

    expect(svc.status).toBe('healthy');
    expect(svc.consecutiveSuccesses).toBe(2);

    const resolved = await Incident.findOne({ serviceId: svc._id });
    expect(resolved?.status).toBe('resolved');
    expect(resolved?.autoResolved).toBe(true);
    expect(resolved?.downtimeSeconds).toBeGreaterThan(0);
    expect(resolved?.timeline.some((t) => t.stage === 'recovered')).toBe(true);
  });
});
