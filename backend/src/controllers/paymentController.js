import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import StoreSettings from '../models/StoreSettings.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { env } from '../config/env.js';
import {
  getRazorpayInstance,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from '../config/razorpay.js';
import { sendOrderConfirmationEmail } from '../services/emailService.js';

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentStatus === 'paid') {
    return res.json({
      success: true,
      message: 'Payment already verified',
      order,
    });
  }

  if (order.orderStatus === 'cancelled') {
    throw new ApiError(400, 'Cannot verify payment for a cancelled order');
  }

  // Ensure the provided razorpayOrderId belongs to this order
  const paymentRecord = await Payment.findOne({
    order: order._id,
    razorpayOrderId,
  });

  if (!paymentRecord) {
    throw new ApiError(400, 'Razorpay order ID does not match this order');
  }

  const isValidSignature = verifyRazorpaySignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!isValidSignature) {
    paymentRecord.status = 'failed';
    paymentRecord.failureReason = 'Invalid payment signature';
    await paymentRecord.save();

    order.paymentStatus = 'failed';
    order.statusHistory.push({
      status: order.orderStatus,
      note: 'Razorpay signature verification failed',
    });
    await order.save();

    throw new ApiError(400, 'Payment signature verification failed');
  }

  // Prevent replay of an already-used razorpayPaymentId on another order
  const duplicatePayment = await Payment.findOne({
    razorpayPaymentId,
    _id: { $ne: paymentRecord._id },
  });
  if (duplicatePayment) {
    throw new ApiError(409, 'This payment ID has already been recorded');
  }

  paymentRecord.razorpayPaymentId = razorpayPaymentId;
  paymentRecord.razorpaySignature = razorpaySignature;
  paymentRecord.status = 'captured';
  await paymentRecord.save();

  order.paymentStatus = 'paid';
  order.orderStatus = 'confirmed';
  order.statusHistory.push({
    status: 'confirmed',
    note: `Razorpay payment verified (${razorpayPaymentId})`,
  });
  await order.save();

  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { items: [], couponCode: '' }
  );

  const settings = await StoreSettings.getOrCreate();
  await sendOrderConfirmationEmail(order, settings.storeName);

  res.json({
    success: true,
    message: 'Payment verified and order confirmed!',
    order,
  });
});

export const recordRazorpayFailure = asyncHandler(async (req, res) => {
  const { orderId, razorpayOrderId, reason = 'Payment failed or cancelled by customer' } =
    req.body;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentStatus === 'paid') {
    return res.json({
      success: true,
      message: 'Order is already paid',
      order,
    });
  }

  if (razorpayOrderId) {
    await Payment.findOneAndUpdate(
      { order: order._id, razorpayOrderId },
      { status: 'failed', failureReason: reason }
    );
  }

  order.paymentStatus = 'failed';
  order.statusHistory.push({
    status: order.orderStatus,
    note: `Payment failed: ${reason}`,
  });
  await order.save();

  res.json({
    success: true,
    message: 'Payment failure recorded. You can retry payment anytime from this page or your account.',
    order,
  });
});

export const retryRazorpayPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentMethod === 'cod') {
    throw new ApiError(400, 'Retry is only supported for online payments');
  }

  if (order.paymentStatus === 'paid') {
    throw new ApiError(400, 'This order has already been paid');
  }

  if (order.orderStatus === 'cancelled') {
    throw new ApiError(400, 'Cancelled orders cannot be paid. Please place a new order.');
  }

  const razorpay = getRazorpayInstance();
  const settings = await StoreSettings.getOrCreate();
  let razorpayOrder = null;
  let paymentMode = 'razorpay_live';

  if (razorpay) {
    razorpayOrder = await razorpay.orders.create({
      amount: Math.round(order.pricing.totalAmount * 100),
      currency: settings.currencyCode || 'INR',
      receipt: `${order.orderNumber}-R`,
      notes: {
        orderNumber: order.orderNumber,
        retry: 'true',
      },
    });
  } else if (!env.isProd) {
    razorpayOrder = {
      id: `order_sandbox_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      amount: Math.round(order.pricing.totalAmount * 100),
      currency: settings.currencyCode || 'INR',
      receipt: `${order.orderNumber}-R`,
    };
    paymentMode = 'razorpay_sandbox';
  } else {
    throw new ApiError(503, 'Razorpay credentials are not configured on the server');
  }

  await Payment.create({
    order: order._id,
    user: req.user._id,
    gateway: 'razorpay',
    razorpayOrderId: razorpayOrder.id,
    amount: order.pricing.totalAmount,
    currency: settings.currencyCode || 'INR',
    status: 'created',
    method: order.paymentMethod,
  });

  res.json({
    success: true,
    order,
    razorpayOrder,
    paymentMode,
    razorpayKeyId: env.razorpay.keyId,
  });
});

export const verifySandboxPayment = asyncHandler(async (req, res) => {
  if (env.isProd) {
    throw new ApiError(403, 'Sandbox payment confirmation is disabled in production');
  }

  const {
    orderId,
    razorpayOrderId,
    outcome = 'success',
    method = 'upi',
    failureReason = 'Payment declined in sandbox simulator',
  } = req.body;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentStatus === 'paid') {
    return res.json({ success: true, message: 'Payment already confirmed', order });
  }

  if (order.orderStatus === 'cancelled') {
    throw new ApiError(400, 'Cannot complete payment for a cancelled order');
  }

  const paymentRecord = await Payment.findOne({
    order: order._id,
    razorpayOrderId,
  });

  if (!paymentRecord || !razorpayOrderId.startsWith('order_sandbox_')) {
    throw new ApiError(400, 'Invalid sandbox payment order reference');
  }

  if (outcome === 'failure') {
    paymentRecord.status = 'failed';
    paymentRecord.failureReason = failureReason;
    await paymentRecord.save();

    order.paymentStatus = 'failed';
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Sandbox payment failed: ${failureReason}`,
    });
    await order.save();

    throw new ApiError(400, failureReason);
  }

  const sandboxPaymentId = `pay_sandbox_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  paymentRecord.razorpayPaymentId = sandboxPaymentId;
  paymentRecord.status = 'captured';
  paymentRecord.method = method;
  await paymentRecord.save();

  order.paymentStatus = 'paid';
  order.orderStatus = 'confirmed';
  order.statusHistory.push({
    status: 'confirmed',
    note: `Sandbox ${method.toUpperCase()} payment verified (${sandboxPaymentId})`,
  });
  await order.save();

  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], couponCode: '' });

  const settings = await StoreSettings.getOrCreate();
  await sendOrderConfirmationEmail(order, settings.storeName);

  res.json({
    success: true,
    message: 'Payment confirmed and order placed!',
    order,
  });
});

export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody || JSON.stringify(req.body);

  const isValid = verifyRazorpayWebhookSignature(rawBody, signature);
  if (!isValid) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature');
  }

  const event = req.body?.event;
  const paymentEntity = req.body?.payload?.payment?.entity;

  if (!event || !paymentEntity) {
    return res.json({ received: true });
  }

  const razorpayOrderId = paymentEntity.order_id;
  const razorpayPaymentId = paymentEntity.id;

  const payment = await Payment.findOne({ razorpayOrderId });
  if (!payment) {
    return res.json({ received: true, unmatched: true });
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    return res.json({ received: true });
  }

  if (event === 'payment.captured' || event === 'order.paid') {
    if (order.paymentStatus !== 'paid') {
      payment.razorpayPaymentId = razorpayPaymentId;
      payment.status = 'captured';
      payment.method = paymentEntity.method || '';
      payment.webhookPayload = req.body;
      await payment.save();

      order.paymentStatus = 'paid';
      if (order.orderStatus === 'pending') {
        order.orderStatus = 'confirmed';
      }
      order.statusHistory.push({
        status: order.orderStatus,
        note: `Payment confirmed via Razorpay webhook (${razorpayPaymentId})`,
      });
      await order.save();

      await Cart.findOneAndUpdate({ user: order.user }, { items: [], couponCode: '' });
    }
  } else if (event === 'payment.failed') {
    if (order.paymentStatus !== 'paid') {
      payment.status = 'failed';
      payment.failureReason =
        paymentEntity.error_description || 'Razorpay reported payment failure';
      payment.webhookPayload = req.body;
      await payment.save();

      order.paymentStatus = 'failed';
      order.statusHistory.push({
        status: order.orderStatus,
        note: `Payment failed via webhook: ${payment.failureReason}`,
      });
      await order.save();
    }
  }

  res.json({ received: true });
});
