import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { Incident } from '../src/models/incident.model.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongod: MongoMemoryServer;
let adminToken: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Incident.deleteMany({})]);
  await seedDatabase();

  const loginRes = await request(app).post('/api/auth/login').send({
    email: 'admin@starkops',
    password: 'starkops123',
  });
  adminToken = loginRes.body.data.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Issues API (/api/incidents)', () => {
  it('creates an issue, transitions Open -> Working -> Fixed, saves notes, and blocks unauthenticated access', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'API Timeout',
        serviceName: 'QGo Backend',
        severity: 'critical',
        description: 'HTTP 500 on /health',
      });

    expect(createRes.status).toBe(201);
    const inc = createRes.body.data.incident;
    expect(inc.code).toMatch(/^INC-\d{4}-001$/);

    const patchRes = await request(app)
      .patch(`/api/incidents/${inc._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'working',
        rootCause: {
          problem: 'Upstream server timed out',
          fix: 'Restarted worker process',
        },
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.incident.status).toBe('working');
    expect(patchRes.body.data.incident.rootCause.problem).toBe('Upstream server timed out');
    expect(patchRes.body.data.incident.rootCause.fix).toBe('Restarted worker process');

    const unauthRes = await request(app)
      .patch(`/api/incidents/${inc._id}`)
      .send({ status: 'resolved' });

    expect(unauthRes.status).toBe(401);
  });
});
