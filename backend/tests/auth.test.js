import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import Product from '../src/models/Product.js';
import User from '../src/models/User.js';
import { syncAdminCredentialsFromEnv } from '../src/services/adminSyncService.js';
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

  it('syncs existing admin credentials from SEED_ADMIN_* env vars without resetting data', async () => {
    const prevEmail = process.env.SEED_ADMIN_EMAIL;
    const prevPassword = process.env.SEED_ADMIN_PASSWORD;

    try {
      const initialProductCount = await Product.countDocuments();
      expect(initialProductCount).toBeGreaterThan(0);

      process.env.SEED_ADMIN_EMAIL = 'admin@kansostudio.com';
      process.env.SEED_ADMIN_PASSWORD = 'TempAdminEnvPass#2026';

      const syncResult = await syncAdminCredentialsFromEnv();
      expect(syncResult).toMatchObject({ synced: true, action: 'updated' });
      expect(await Product.countDocuments()).toBe(initialProductCount);

      const dbAdmin = await User.findById(syncResult.userId).select('+password +adminEnvSyncHash');
      expect(dbAdmin.password).toMatch(/^\$2[aby]\$/);

      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: 'admin@kansostudio.com',
        password: 'TempAdminEnvPass#2026',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.role).toBe('admin');

      const secondSync = await syncAdminCredentialsFromEnv();
      expect(secondSync).toEqual({ synced: false, reason: 'already_synced' });
    } finally {
      if (prevEmail === undefined) delete process.env.SEED_ADMIN_EMAIL;
      else process.env.SEED_ADMIN_EMAIL = prevEmail;

      if (prevPassword === undefined) delete process.env.SEED_ADMIN_PASSWORD;
      else process.env.SEED_ADMIN_PASSWORD = prevPassword;
    }
  });

  it('preserves in-app admin password changes when SEED_ADMIN_* env vars are unchanged', async () => {
    const prevEmail = process.env.SEED_ADMIN_EMAIL;
    const prevPassword = process.env.SEED_ADMIN_PASSWORD;

    try {
      process.env.SEED_ADMIN_EMAIL = 'admin@kansostudio.com';
      process.env.SEED_ADMIN_PASSWORD = 'EnvBaselinePass#2026';
      const baselineSync = await syncAdminCredentialsFromEnv();
      expect(baselineSync.synced).toBe(true);

      const baselineLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'admin@kansostudio.com',
        password: 'EnvBaselinePass#2026',
      });
      expect(baselineLogin.status).toBe(200);

      const changeRes = await request(app)
        .put('/api/v1/users/password')
        .set('Authorization', `Bearer ${baselineLogin.body.token}`)
        .send({
          currentPassword: 'EnvBaselinePass#2026',
          newPassword: 'InAppChangedPass#2026',
        });
      expect(changeRes.status).toBe(200);

      // Restart / re-sync with unchanged env vars must keep the in-app password
      const restartSync = await syncAdminCredentialsFromEnv();
      expect(restartSync).toEqual({ synced: false, reason: 'already_synced' });

      const inAppLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'admin@kansostudio.com',
        password: 'InAppChangedPass#2026',
      });
      expect(inAppLogin.status).toBe(200);

      const staleEnvLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'admin@kansostudio.com',
        password: 'EnvBaselinePass#2026',
      });
      expect(staleEnvLogin.status).toBe(401);

      // Changing SEED_ADMIN_PASSWORD afterwards intentionally overrides it again
      process.env.SEED_ADMIN_PASSWORD = 'EnvOverridePass#2026';
      const overrideSync = await syncAdminCredentialsFromEnv();
      expect(overrideSync).toMatchObject({ synced: true, action: 'updated' });

      const overrideLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'admin@kansostudio.com',
        password: 'EnvOverridePass#2026',
      });
      expect(overrideLogin.status).toBe(200);
    } finally {
      if (prevEmail === undefined) delete process.env.SEED_ADMIN_EMAIL;
      else process.env.SEED_ADMIN_EMAIL = prevEmail;

      if (prevPassword === undefined) delete process.env.SEED_ADMIN_PASSWORD;
      else process.env.SEED_ADMIN_PASSWORD = prevPassword;
    }
  });
});
