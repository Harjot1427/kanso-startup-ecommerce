import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { env } from '../config/env.js';
import { getRazorpayInstance } from '../config/razorpay.js';
import { calculateOrderSummary } from '../utils/pricing.js';
import { generateOrderNumber } from '../utils/slugify.js';
import {
  reserveStockForItems,
  restoreStockForOrder,
  rollbackReservedStock,
} from '../services/stockService.js';
import { sendOrderConfirmationEmail } from '../services/emailService.js';
import { generateOrderInvoicePdf } from '../services/invoiceService.js';

export const createOrder = asyncHandler(async (req, res) => {
  const {
    shippingAddress,
    paymentMethod,
    couponCode = '',
    idempotencyKey,
    saveAddress = false,
    notes = '',
    buyNowItem,
  } = req.body;

  // Idempotency guard to prevent duplicate orders on double-submit or retry
  if (idempotencyKey) {
    const existingOrder = await Order.findOne({
      user: req.user._id,
      idempotencyKey,
      orderStatus: { $ne: 'cancelled' },
    });

    if (existingOrder) {
      let existingRazorpayOrder = null;
      let existingPaymentMode = null;
      if (existingOrder.paymentMethod !== 'cod' && existingOrder.paymentStatus === 'pending') {
        const payment = await Payment.findOne({ order: existingOrder._id }).sort({ createdAt: -1 });
        if (payment?.razorpayOrderId) {
          existingRazorpayOrder = {
            id: payment.razorpayOrderId,
            amount: Math.round(existingOrder.pricing.totalAmount * 100),
            currency: payment.currency || 'INR',
          };
          existingPaymentMode = payment.razorpayOrderId.startsWith('order_sandbox_')
            ? 'razorpay_sandbox'
            : 'razorpay_live';
        }
      }
      return res.status(200).json({
        success: true,
        message: 'Existing order retrieved',
        order: existingOrder,
        razorpayOrder: existingRazorpayOrder,
        paymentMode: existingPaymentMode,
        razorpayKeyId: env.razorpay.keyId,
      });
    }
  }

  let rawItems = [];
  let activeCouponCode = couponCode;
  let userCart = null;

  if (buyNowItem) {
    rawItems = [
      {
        product: buyNowItem.productId,
        quantity: buyNowItem.quantity,
        size: buyNowItem.size || '',
        color: buyNowItem.color || '',
      },
    ];
  } else {
    userCart = await Cart.findOne({ user: req.user._id });
    if (!userCart || userCart.items.length === 0) {
      throw new ApiError(400, 'Your shopping cart is empty');
    }
    rawItems = userCart.items;
    if (!activeCouponCode && userCart.couponCode) {
      activeCouponCode = userCart.couponCode;
    }
  }

  const { orderItems, coupon, settings, pricing } = await calculateOrderSummary(
    rawItems,
    activeCouponCode
  );

  if (paymentMethod === 'cod' && !settings.codEnabled) {
    throw new ApiError(400, 'Cash on Delivery is currently disabled for this store');
  }

  // Reserve stock atomically
  const reservedItems = await reserveStockForItems(orderItems);

  let couponClaimed = false;
  try {
    // Atomically increment coupon usage if applied
    if (coupon) {
      const updatedCoupon = await Coupon.findOneAndUpdate(
        {
          _id: coupon._id,
          isActive: true,
          $or: [
            { usageLimit: null },
            { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
          ],
        },
        { $inc: { usedCount: 1 } },
        { new: true }
      );
      if (!updatedCoupon) {
        throw new ApiError(409, `Coupon "${coupon.code}" has reached its usage limit`);
      }
      couponClaimed = true;
    }

    const orderNumber = generateOrderNumber();
    let razorpayOrder = null;
    let paymentMode = null;

    if (paymentMethod !== 'cod') {
      const razorpay = getRazorpayInstance();
      if (razorpay) {
        razorpayOrder = await razorpay.orders.create({
          amount: Math.round(pricing.totalAmount * 100),
          currency: settings.currencyCode || 'INR',
          receipt: orderNumber,
          notes: {
            orderNumber,
            userId: String(req.user._id),
            preferredMethod: paymentMethod,
          },
        });
        paymentMode = 'razorpay_live';
      } else if (!env.isProd) {
        razorpayOrder = {
          id: `order_sandbox_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          amount: Math.round(pricing.totalAmount * 100),
          currency: settings.currencyCode || 'INR',
          receipt: orderNumber,
        };
        paymentMode = 'razorpay_sandbox';
      } else {
        throw new ApiError(
          503,
          'Razorpay credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET or choose Cash on Delivery.'
        );
      }
    }

    const initialOrderStatus = paymentMethod === 'cod' ? 'confirmed' : 'pending';

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      items: orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus: 'pending',
      orderStatus: initialOrderStatus,
      pricing,
      notes,
      statusHistory: [
        {
          status: initialOrderStatus,
          note:
            paymentMethod === 'cod'
              ? 'Order confirmed with Cash on Delivery'
              : `Order created (${paymentMethod.toUpperCase()}), awaiting payment confirmation`,
        },
      ],
    });

    await Payment.create({
      order: order._id,
      user: req.user._id,
      gateway: paymentMethod === 'cod' ? 'cod' : 'razorpay',
      ...(razorpayOrder ? { razorpayOrderId: razorpayOrder.id } : {}),
      amount: pricing.totalAmount,
      currency: settings.currencyCode || 'INR',
      status: paymentMethod === 'cod' ? 'cod_pending' : 'created',
      method: paymentMethod,
    });

    if (saveAddress) {
      const user = await User.findById(req.user._id);
      if (user) {
        const isFirst = user.addresses.length === 0;
        user.addresses.push({
          label: 'Saved from checkout',
          fullName: shippingAddress.fullName,
          phone: shippingAddress.phone,
          addressLine1: shippingAddress.addressLine1,
          addressLine2: shippingAddress.addressLine2 || '',
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.postalCode,
          country: shippingAddress.country || 'India',
          isDefault: isFirst,
        });
        await user.save();
      }
    }

    if (paymentMethod === 'cod') {
      if (!buyNowItem && userCart) {
        userCart.items = [];
        userCart.couponCode = '';
        await userCart.save();
      }
      await sendOrderConfirmationEmail(order, settings.storeName);
    }

    return res.status(201).json({
      success: true,
      message:
        paymentMethod === 'cod'
          ? 'Order placed successfully!'
          : 'Order initialized. Complete payment to confirm.',
      order,
      ...(razorpayOrder
        ? {
            razorpayOrder,
            paymentMode,
            razorpayKeyId: env.razorpay.keyId,
          }
        : {}),
    });
  } catch (err) {
    await rollbackReservedStock(reservedItems);
    if (couponClaimed && coupon) {
      await Coupon.updateOne({ _id: coupon._id, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
    }
    throw err;
  }
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status = '' } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = { user: req.user._id };
  if (status) {
    filter.orderStatus = status;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const getOrderDetails = asyncHandler(async (req, res) => {
  const { idOrNumber } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrNumber);

  const query = isObjectId ? { _id: idOrNumber } : { orderNumber: idOrNumber };
  if (req.user.role !== 'admin') {
    query.user = req.user._id;
  }

  const order = await Order.findOne(query).lean();
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const payments = await Payment.find({ order: order._id }).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    order,
    payments,
  });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason = 'Cancelled by customer' } = req.body || {};

  const order = await Order.findOne({ _id: id, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.orderStatus === 'cancelled') {
    throw new ApiError(400, 'Order is already cancelled');
  }

  if (['shipped', 'delivered'].includes(order.orderStatus)) {
    throw new ApiError(
      400,
      'Orders that have already shipped or been delivered cannot be cancelled. Please submit a return inquiry.'
    );
  }

  if (order.orderStatus === 'processing') {
    order.cancellation = {
      requested: true,
      reason,
      requestedAt: new Date(),
      status: 'requested',
    };
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Cancellation requested by customer: ${reason}`,
    });
    await order.save();
    return res.json({
      success: true,
      message: 'Cancellation request submitted for admin approval',
      order,
    });
  }

  // Pending or Confirmed: cancel immediately & restore stock atomically
  order.orderStatus = 'cancelled';
  order.cancellation = {
    requested: true,
    reason,
    requestedAt: new Date(),
    status: 'approved',
    resolvedAt: new Date(),
  };

  if (order.paymentStatus === 'paid') {
    order.refund = {
      status: 'pending',
      amount: order.pricing.totalAmount,
      notes: 'Auto-queued for refund upon customer cancellation',
    };
  }

  order.statusHistory.push({
    status: 'cancelled',
    note: `Cancelled by customer: ${reason}`,
  });

  await order.save();
  await restoreStockForOrder(order._id);

  res.json({
    success: true,
    message: 'Order cancelled and inventory restored',
    order,
  });
});

export const downloadInvoice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = { _id: id };
  if (req.user.role !== 'admin') {
    query.user = req.user._id;
  }

  const order = await Order.findOne(query).lean();
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  await generateOrderInvoicePdf(order, res);
});
