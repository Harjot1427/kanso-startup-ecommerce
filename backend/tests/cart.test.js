import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { setupTestDatabase, teardownTestDatabase } from './testHelper.js';

describe('Catalog, Cart & Coupon API', () => {
  let token = '';
  let sampleProduct = null;

  beforeAll(async () => {
    const seed = await setupTestDatabase();
    sampleProduct = seed.products[0]; // Haku Matte Stoneware Mug Set (price 1890, discount 1490, stock 28)

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'customer@kansostudio.com',
      password: 'Customer@12345',
    });
    token = loginRes.body.token;
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('lists at least 20 seeded products and 5 categories with filtering & pagination', async () => {
    const catRes = await request(app).get('/api/v1/categories');
    expect(catRes.status).toBe(200);
    expect(catRes.body.categories.length).toBe(5);

    const prodRes = await request(app).get('/api/v1/products?limit=24');
    expect(prodRes.status).toBe(200);
    expect(prodRes.body.pagination.total).toBeGreaterThanOrEqual(20);

    const filteredRes = await request(app).get(
      '/api/v1/products?category=home-ceramics&sort=price_asc'
    );
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.products.length).toBeGreaterThan(0);
    expect(
      filteredRes.body.products.every((p) => p.category.slug === 'home-ceramics')
    ).toBe(true);
  });

  it('adds items to cart, enforces stock limits, and applies coupons server-side', async () => {
    const addRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({
        productId: String(sampleProduct._id),
        quantity: 2,
        size: '320 ml',
        color: 'Oat Speckle',
      });

    expect(addRes.status).toBe(201);
    expect(addRes.body.cart.items).toHaveLength(1);
    expect(addRes.body.cart.pricing.itemsSubtotal).toBe(1490 * 2);

    // Prevent ordering above stock
    const overStockRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({
        productId: String(sampleProduct._id),
        quantity: 999,
      });
    expect(overStockRes.status).toBe(400);

    // Apply WELCOME10 coupon (10% off up to 500 -> 298 off 2980 = 2682; free shipping >= 1999)
    const couponRes = await request(app)
      .post('/api/v1/cart/coupon')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'WELCOME10' });

    expect(couponRes.status).toBe(200);
    expect(couponRes.body.cart.couponCode).toBe('WELCOME10');
    expect(couponRes.body.cart.pricing.couponDiscount).toBe(298);
    expect(couponRes.body.cart.pricing.shippingCharge).toBe(0);
    expect(couponRes.body.cart.pricing.totalAmount).toBe(2682);

    // Reject unknown coupon
    const badCouponRes = await request(app)
      .post('/api/v1/cart/coupon')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'DOESNOTEXIST' });
    expect(badCouponRes.status).toBe(400);
  });

  it('toggles products in customer wishlist', async () => {
    const toggleRes = await request(app)
      .post(`/api/v1/wishlist/toggle/${sampleProduct._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.added).toBe(true);
    expect(
      toggleRes.body.products.some((p) => String(p._id) === String(sampleProduct._id))
    ).toBe(true);
  });
});
