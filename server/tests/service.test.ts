import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { Service } from '../src/models/service.model.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongod: MongoMemoryServer;
let adminToken: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Service.deleteMany({})]);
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

describe('Services API & SSRF Guard (/api/services)', () => {
  it('blocks AWS metadata IP 169.254.169.254 and RFC1918 private IPs', async () => {
    const blockedUrls = [
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.1/health',
      'http://172.16.0.5/status',
      'http://192.168.1.10/api',
      'http://[::ffff:169.254.169.254]/latest/meta-data/',
    ];

    for (const url of blockedUrls) {
      const res = await request(app)
        .post('/api/services')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Blocked Target', url });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('SSRF_BLOCKED');
    }
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/services')
      .send({ name: 'No Auth', url: 'https://example.com/health' });

    expect(res.status).toBe(401);
  });

  it('allows valid external HTTPS app creation and listing', async () => {
    const createRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'QGo Backend',
        url: 'https://qgo-backend.onrender.com/health',
        intervalSeconds: 30,
        timeoutMs: 10000,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.service.name).toBe('QGo Backend');

    const listRes = await request(app)
      .get('/api/services')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.services.length).toBe(1);
  });
});
