import Coupon from '../models/Coupon.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import ApiError from './ApiError.js';

export const getEffectiveUnitPrice = (product) => {
  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price
  ) {
    return Number(product.discountPrice);
  }
  return Number(product.price);
};

export const validateAndComputeCoupon = async (couponCode, itemsSubtotal) => {
  if (!couponCode || !couponCode.trim()) {
    return { coupon: null, couponDiscount: 0, couponCode: '' };
  }

  const normalized = couponCode.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized });

  if (!coupon || !coupon.isActive) {
    throw new ApiError(400, `Coupon "${normalized}" is invalid or inactive`);
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw new ApiError(400, `Coupon "${normalized}" has expired`);
  }

  if (coupon.usageLimit !== null && coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, `Coupon "${normalized}" has reached its usage limit`);
  }

  if (itemsSubtotal < coupon.minOrderValue) {
    throw new ApiError(
      400,
      `Minimum order value of ${coupon.minOrderValue} is required to apply "${normalized}"`
    );
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((itemsSubtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = coupon.discountValue;
  }

  discount = Math.min(discount, itemsSubtotal);
  return {
    coupon,
    couponDiscount: Math.max(0, Math.round(discount)),
    couponCode: coupon.code,
  };
};

/**
 * Validates all cart/checkout line items against current DB Product records
 * and computes authoritative server-side totals.
 */
export const calculateOrderSummary = async (rawItems, couponCode = '') => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ApiError(400, 'Cart is empty');
  }

  const productIds = [...new Set(rawItems.map((i) => String(i.product?._id || i.product)))];
  const products = await Product.find({
    _id: { $in: productIds },
    isPublished: true,
    isArchived: false,
  });

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  let itemsOriginalTotal = 0;
  let itemsSubtotal = 0;
  const orderItems = [];

  for (const raw of rawItems) {
    const productId = String(raw.product?._id || raw.product);
    const product = productMap.get(productId);
    if (!product) {
      throw new ApiError(400, 'One or more products in your cart are no longer available');
    }

    const quantity = Number(raw.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new ApiError(400, `Invalid quantity for "${product.name}"`);
    }

    if (product.stock < quantity) {
      throw new ApiError(
        400,
        product.stock === 0
          ? `"${product.name}" is currently out of stock`
          : `Only ${product.stock} unit(s) of "${product.name}" available in stock`
      );
    }

    if (product.variants?.sizes?.length > 0 && raw.size && !product.variants.sizes.includes(raw.size)) {
      throw new ApiError(400, `Selected size "${raw.size}" is invalid for "${product.name}"`);
    }

    const originalPrice = Number(product.price);
    const unitPrice = getEffectiveUnitPrice(product);
    const lineOriginal = originalPrice * quantity;
    const lineTotal = unitPrice * quantity;

    itemsOriginalTotal += lineOriginal;
    itemsSubtotal += lineTotal;

    orderItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      sku: product.sku || '',
      image: product.images?.[0]?.url || '',
      originalPrice,
      unitPrice,
      quantity,
      size: raw.size || '',
      color: raw.color || '',
      lineTotal,
    });
  }

  const productDiscount = Math.max(0, itemsOriginalTotal - itemsSubtotal);

  let coupon = null;
  let couponDiscount = 0;
  let appliedCouponCode = '';

  if (couponCode && couponCode.trim()) {
    const couponResult = await validateAndComputeCoupon(couponCode, itemsSubtotal);
    coupon = couponResult.coupon;
    couponDiscount = couponResult.couponDiscount;
    appliedCouponCode = couponResult.couponCode;
  }

  const settings = await StoreSettings.getOrCreate();
  const discountedSubtotal = Math.max(0, itemsSubtotal - couponDiscount);
  const shippingCharge =
    discountedSubtotal >= settings.freeShippingThreshold || discountedSubtotal === 0
      ? 0
      : Number(settings.shippingCharge || 0);

  const totalAmount = Math.max(0, discountedSubtotal + shippingCharge);

  return {
    orderItems,
    coupon,
    settings,
    pricing: {
      itemsOriginalTotal,
      itemsSubtotal,
      productDiscount,
      couponCode: appliedCouponCode,
      couponDiscount,
      shippingCharge,
      totalAmount,
    },
  };
};
