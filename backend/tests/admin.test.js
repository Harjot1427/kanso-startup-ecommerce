import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { setupTestDatabase, teardownTestDatabase } from './testHelper.js';

describe('Admin Dashboard API (/api/v1/admin)', () => {
  let adminToken = '';
  let customerToken = '';
  let categoryId = '';
  let customerId = '';

  beforeAll(async () => {
    const seed = await setupTestDatabase();
    categoryId = String(seed.categories[0]._id);
    customerId = String(seed.testCustomer._id);

    const [adminRes, custRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({
        email: 'admin@kansostudio.com',
        password: 'Admin@12345',
      }),
      request(app).post('/api/v1/auth/login').send({
        email: 'customer@kansostudio.com',
        password: 'Customer@12345',
      }),
    ]);

    adminToken = adminRes.body.token;
    customerToken = custRes.body.token;
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('denies non-admin customers from accessing admin endpoints', async () => {
    const res = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);
  });

  it('returns dashboard overview stats, low-stock alerts, and monthly sales', async () => {
    const res = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.stats.totalProducts).toBeGreaterThanOrEqual(20);
    expect(res.body.stats.totalRevenue).toBeGreaterThan(0);
    expect(Array.isArray(res.body.lowStockProducts)).toBe(true);
    expect(res.body.monthlySales).toHaveLength(6);
  });

  it('creates, updates, and archives products; creates coupons; and updates store settings', async () => {
    // Create product
    const createProd = await request(app)
      .post('/api/v1/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Handmade Ceramic Pitcher',
        category: categoryId,
        description: 'Wheel-thrown ceramic water pitcher.',
        price: 2200,
        discountPrice: 1800,
        stock: 15,
        isPublished: true,
      });

    expect(createProd.status).toBe(201);
    const prodId = createProd.body.product._id;

    // Update product
    const updateProd = await request(app)
      .put(`/api/v1/admin/products/${prodId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stock: 25, isFeatured: true });
    expect(updateProd.status).toBe(200);
    expect(updateProd.body.product.stock).toBe(25);

    // Archive product
    const archiveProd = await request(app)
      .delete(`/api/v1/admin/products/${prodId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(archiveProd.status).toBe(200);
    expect(archiveProd.body.product.isArchived).toBe(true);

    // Create coupon
    const couponRes = await request(app)
      .post('/api/v1/admin/coupons')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'ADMIN25',
        description: '25% admin test coupon',
        discountType: 'percentage',
        discountValue: 25,
        minOrderValue: 1000,
        expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
      });
    expect(couponRes.status).toBe(201);

    // Block and unblock customer
    const blockRes = await request(app)
      .patch(`/api/v1/admin/customers/${customerId}/block`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(blockRes.status).toBe(200);
    expect(blockRes.body.customer.isBlocked).toBe(true);

    const unblockRes = await request(app)
      .patch(`/api/v1/admin/customers/${customerId}/block`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(unblockRes.status).toBe(200);
    expect(unblockRes.body.customer.isBlocked).toBe(false);

    // Update Store Settings & verify public endpoint reflects it
    const settingsRes = await request(app)
      .put('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        storeName: 'Kanso Atelier',
        shippingCharge: 79,
        freeShippingThreshold: 1499,
      });
    expect(settingsRes.status).toBe(200);

    const publicStoreRes = await request(app).get('/api/v1/store');
    expect(publicStoreRes.status).toBe(200);
    expect(publicStoreRes.body.settings.storeName).toBe('Kanso Atelier');
    expect(publicStoreRes.body.settings.shippingCharge).toBe(79);
  });
});
