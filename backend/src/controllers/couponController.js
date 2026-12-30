import Coupon from '../models/Coupon.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateAndComputeCoupon } from '../utils/pricing.js';

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, itemsSubtotal = 0 } = req.body;
  const result = await validateAndComputeCoupon(code, Number(itemsSubtotal));

  res.json({
    success: true,
    coupon: {
      code: result.coupon.code,
      description: result.coupon.description,
      discountType: result.coupon.discountType,
      discountValue: result.coupon.discountValue,
      minOrderValue: result.coupon.minOrderValue,
      maxDiscount: result.coupon.maxDiscount,
    },
    couponDiscount: result.couponDiscount,
  });
});

export const getActivePromos = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({
    isActive: true,
    expiresAt: { $gt: new Date() },
  })
    .select('code description discountType discountValue minOrderValue maxDiscount expiresAt')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.json({
    success: true,
    coupons,
  });
});
