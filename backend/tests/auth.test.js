import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { setupTestDatabase, teardownTestDatabase } from './testHelper.js';

describe('Authentication API (/api/v1/auth)', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('registers a new customer, rejects duplicate emails, and logs in', async () => {
    const registerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Kavya Rao',
      email: 'kavya@example.com',
      password: 'Password@123',
      phone: '+91 99001 11223',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.success).toBe(true);
    expect(registerRes.body.token).toBeTruthy();
    expect(registerRes.body.user.role).toBe('customer');

    // Duplicate email rejected
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Kavya Duplicate',
      email: 'kavya@example.com',
      password: 'Password@123',
    });
    expect(dupRes.status).toBe(409);

    // Wrong password rejected
    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'kavya@example.com',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    // Valid login succeeds and /me returns profile
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'kavya@example.com',
      password: 'Password@123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('kavya@example.com');
  });

  it('blocks suspended accounts from logging in or calling protected routes', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'customer@kansostudio.com',
      password: 'Customer@12345',
    });
    const token = loginRes.body.token;

    await User.updateOne({ email: 'customer@kansostudio.com' }, { isBlocked: true });

    const blockedMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(blockedMe.status).toBe(403);

    const blockedLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'customer@kansostudio.com',
      password: 'Customer@12345',
    });
    expect(blockedLogin.status).toBe(403);

    // Restore for subsequent suites if needed
    await User.updateOne({ email: 'customer@kansostudio.com' }, { isBlocked: false });
  });

  it('handles forgot-password and reset-password flow', async () => {
    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'customer@kansostudio.com' });

    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.devResetToken).toBeTruthy();

    const resetRes = await request(app)
      .post(`/api/v1/auth/reset-password/${forgotRes.body.devResetToken}`)
      .send({ password: 'NewPassword@123' });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.token).toBeTruthy();

    const loginNew = await request(app).post('/api/v1/auth/login').send({
      email: 'customer@kansostudio.com',
      password: 'NewPassword@123',
    });
    expect(loginNew.status).toBe(200);
  });
});
