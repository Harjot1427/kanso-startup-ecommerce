import crypto from 'crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import Order from '../src/models/Order.js';
import Payment from '../src/models/Payment.js';
import Product from '../src/models/Product.js';
import { setupTestDatabase, teardownTestDatabase } from './testHelper.js';

describe('Checkout, Orders, Razorpay Verification & Stock Atomicity', () => {
  let token = '';
  let userId = '';
  let targetProduct = null;

  beforeAll(async () => {
    const seed = await setupTestDatabase();
    targetProduct = seed.products[0]; // stock 28, discountPrice 1490
    userId = String(seed.testCustomer._id);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'customer@kansostudio.com',
      password: 'Customer@12345',
    });
    token = loginRes.body.token;
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('creates COD order idempotently, decrements stock, generates PDF invoice, and restores stock on cancel', async () => {
    const initialStock = targetProduct.stock;

    // Add 2 units to cart
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: String(targetProduct._id), quantity: 2 });

    const shippingAddress = {
      fullName: 'Ananya Sharma',
      email: 'customer@kansostudio.com',
      phone: '+91 98201 55432',
      addressLine1: '14B Rosewood Residency',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
    };

    const idempotencyKey = 'test_idem_order_001';
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        shippingAddress,
        paymentMethod: 'cod',
        couponCode: 'WELCOME10',
        idempotencyKey,
      });

    expect(orderRes.status).toBe(201);
    const createdOrder = orderRes.body.order;
    expect(createdOrder.orderNumber).toMatch(/^KNS-/);
    expect(createdOrder.orderStatus).toBe('confirmed');
    expect(createdOrder.pricing.totalAmount).toBe(2682);

    // Stock decremented atomically
    const afterOrderProduct = await Product.findById(targetProduct._id);
    expect(afterOrderProduct.stock).toBe(initialStock - 2);

    // Retry with same idempotencyKey returns same order without double-charging or double-decrementing
    const dupOrderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        shippingAddress,
        paymentMethod: 'cod',
        couponCode: 'WELCOME10',
        idempotencyKey,
      });
    expect(dupOrderRes.status).toBe(200);
    expect(dupOrderRes.body.order._id).toBe(createdOrder._id);
    const productStillSame = await Product.findById(targetProduct._id);
    expect(productStillSame.stock).toBe(initialStock - 2);

    // Download PDF invoice
    const invoiceRes = await request(app)
      .get(`/api/v1/orders/${createdOrder._id}/invoice`)
      .set('Authorization', `Bearer ${token}`);
    expect(invoiceRes.status).toBe(200);
    expect(invoiceRes.headers['content-type']).toContain('application/pdf');

    // Cancel eligible order and verify stock restoration
    const cancelRes = await request(app)
      .post(`/api/v1/orders/${createdOrder._id}/cancel`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Ordered wrong size' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.order.orderStatus).toBe('cancelled');

    const restoredProduct = await Product.findById(targetProduct._id);
    expect(restoredProduct.stock).toBe(initialStock);
  });

  it('verifies Razorpay payment signature and rejects tampered signatures', async () => {
    env.razorpay.keySecret = 'test_razorpay_secret_key';
    env.razorpay.webhookSecret = 'test_webhook_secret_key';

    const rzpOrderId = 'order_test_99911';
    const order = await Order.create({
      orderNumber: 'KNS-TEST-RZP01',
      user: userId,
      items: [
        {
          product: targetProduct._id,
          name: targetProduct.name,
          slug: targetProduct.slug,
          originalPrice: targetProduct.price,
          unitPrice: targetProduct.discountPrice,
          quantity: 1,
          lineTotal: targetProduct.discountPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Ananya Sharma',
        email: 'customer@kansostudio.com',
        phone: '+91 98201 55432',
        addressLine1: '14B Rosewood Residency',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
      },
      paymentMethod: 'razorpay',
      paymentStatus: 'pending',
      orderStatus: 'pending',
      pricing: {
        itemsOriginalTotal: targetProduct.price,
        itemsSubtotal: targetProduct.discountPrice,
        productDiscount: targetProduct.price - targetProduct.discountPrice,
        couponDiscount: 0,
        shippingCharge: 99,
        totalAmount: targetProduct.discountPrice + 99,
      },
    });

    await Payment.create({
      order: order._id,
      user: userId,
      gateway: 'razorpay',
      razorpayOrderId: rzpOrderId,
      amount: order.pricing.totalAmount,
      status: 'created',
    });

    // Tampered signature rejected
    const badVerify = await request(app)
      .post('/api/v1/payments/razorpay/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId: String(order._id),
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: 'pay_test_12345',
        razorpaySignature: 'tampered_signature_value',
      });
    expect(badVerify.status).toBe(400);

    // Valid HMAC-SHA256 signature accepted
    const rzpPaymentId = 'pay_test_valid_777';
    const validSig = crypto
      .createHmac('sha256', env.razorpay.keySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest('hex');

    const goodVerify = await request(app)
      .post('/api/v1/payments/razorpay/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId: String(order._id),
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: validSig,
      });

    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.order.paymentStatus).toBe('paid');
    expect(goodVerify.body.order.orderStatus).toBe('confirmed');
  });

  it('supports UPI/Card/NetBanking/Wallet sandbox flow, failure recording, and payment retry', async () => {
    const prevKeyId = env.razorpay.keyId;
    const prevSecret = env.razorpay.keySecret;
    env.razorpay.keyId = '';
    env.razorpay.keySecret = '';

    try {
      await request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: String(targetProduct._id), quantity: 1 });

      const createRes = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${token}`)
        .send({
          shippingAddress: {
            fullName: 'Ananya Sharma',
            email: 'customer@kansostudio.com',
            phone: '+91 98201 55432',
            addressLine1: '14B Rosewood Residency',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
            country: 'India',
          },
          paymentMethod: 'upi',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.paymentMode).toBe('razorpay_sandbox');
      const orderId = createRes.body.order._id;
      const firstRzpId = createRes.body.razorpayOrder.id;

      // Simulate payment failure
      const failRes = await request(app)
        .post('/api/v1/payments/sandbox/verify')
        .set('Authorization', `Bearer ${token}`)
        .send({
          orderId,
          razorpayOrderId: firstRzpId,
          outcome: 'failure',
          method: 'upi',
        });
      expect(failRes.status).toBe(400);

      // Retry payment
      const retryRes = await request(app)
        .post(`/api/v1/payments/razorpay/retry/${orderId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(retryRes.status).toBe(200);
      expect(retryRes.body.paymentMode).toBe('razorpay_sandbox');

      // Succeed payment
      const okRes = await request(app)
        .post('/api/v1/payments/sandbox/verify')
        .set('Authorization', `Bearer ${token}`)
        .send({
          orderId,
          razorpayOrderId: retryRes.body.razorpayOrder.id,
          outcome: 'success',
          method: 'upi',
        });
      expect(okRes.status).toBe(200);
      expect(okRes.body.order.paymentStatus).toBe('paid');
      expect(okRes.body.order.orderStatus).toBe('confirmed');
    } finally {
      env.razorpay.keyId = prevKeyId;
      env.razorpay.keySecret = prevSecret;
    }
  });
});
