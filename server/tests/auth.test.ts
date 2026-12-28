import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await User.deleteMany({});
  await seedDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Single-Admin Auth API (/api/auth)', () => {
  it('succeeds ONLY with admin@starkops / starkops123 and resolves /api/auth/me', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@starkops',
      password: 'starkops123',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.token).toBeTruthy();
    expect(loginRes.body.data.user.name).toBe('Kishore');
    expect(loginRes.body.data.user.email).toBe('admin@starkops');
    expect(loginRes.body.data.user.role).toBe('admin');
    expect(loginRes.body.data.user.passwordHash).toBeUndefined();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('admin@starkops');
  });

  it('returns 401 for wrong email or wrong password', async () => {
    const wrongEmail = await request(app).post('/api/auth/login').send({
      email: 'someone@starkops',
      password: 'starkops123',
    });
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.body.error.message).toBe('Invalid email or password.');

    const wrongPw = await request(app).post('/api/auth/login').send({
      email: 'admin@starkops',
      password: 'wrongpassword',
    });
    expect(wrongPw.status).toBe(401);
    expect(wrongPw.body.error.message).toBe('Invalid email or password.');
  });

  it('returns 403 on POST /api/auth/register because registration is disabled', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Stranger',
      email: 'stranger@starkops.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toBe('Registration is disabled.');
  });

  it('returns 401 when accessing protected routes without a token', async () => {
    const [meRes, appsRes, issuesRes, alertsRes] = await Promise.all([
      request(app).get('/api/auth/me'),
      request(app).get('/api/services'),
      request(app).get('/api/incidents'),
      request(app).get('/api/alerts'),
    ]);

    expect(meRes.status).toBe(401);
    expect(appsRes.status).toBe(401);
    expect(issuesRes.status).toBe(401);
    expect(alertsRes.status).toBe(401);
  });
});
