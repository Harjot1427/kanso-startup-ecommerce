import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getEffectiveUnitPrice, validateAndComputeCoupon } from '../utils/pricing.js';

export const formatCartResponse = async (cartDoc) => {
  const settings = await StoreSettings.getOrCreate();

  if (!cartDoc) {
    return {
      items: [],
      couponCode: '',
      couponWarning: '',
      pricing: {
        itemsOriginalTotal: 0,
        itemsSubtotal: 0,
        productDiscount: 0,
        couponDiscount: 0,
        shippingCharge: 0,
        totalAmount: 0,
        freeShippingThreshold: settings.freeShippingThreshold,
        amountToFreeShipping: settings.freeShippingThreshold,
      },
    };
  }

  await cartDoc.populate({
    path: 'items.product',
    select: 'name slug price discountPrice stock images variants isPublished isArchived category',
    populate: { path: 'category', select: 'name slug isActive isArchived' },
  });

  const validItems = [];
  let dirty = false;

  for (const item of cartDoc.items) {
    const p = item.product;
    if (!p || !p.isPublished || p.isArchived) {
      dirty = true;
      continue;
    }
    validItems.push(item);
  }

  if (dirty) {
    cartDoc.items = validItems;
    await cartDoc.save();
  }

  let itemsOriginalTotal = 0;
  let itemsSubtotal = 0;

  const formattedItems = validItems.map((item) => {
    const p = item.product;
    const originalPrice = Number(p.price);
    const unitPrice = getEffectiveUnitPrice(p);
    const qty = Math.min(item.quantity, Math.max(1, p.stock || 1));

    itemsOriginalTotal += originalPrice * item.quantity;
    itemsSubtotal += unitPrice * item.quantity;

    return {
      _id: item._id,
      product: {
        _id: p._id,
        name: p.name,
        slug: p.slug,
        price: originalPrice,
        discountPrice: p.discountPrice,
        effectivePrice: unitPrice,
        stock: p.stock,
        image: p.images?.[0]?.url || '',
        categoryName: p.category?.name || '',
      },
      quantity: item.quantity,
      size: item.size || '',
      color: item.color || '',
      lineTotal: unitPrice * item.quantity,
      exceedsStock: item.quantity > p.stock,
      outOfStock: p.stock <= 0,
      maxAllowed: p.stock,
      clampedQuantity: qty,
    };
  });

  const productDiscount = Math.max(0, itemsOriginalTotal - itemsSubtotal);
  let couponDiscount = 0;
  let couponCode = cartDoc.couponCode || '';
  let couponWarning = '';

  if (couponCode && itemsSubtotal > 0) {
    try {
      const couponResult = await validateAndComputeCoupon(couponCode, itemsSubtotal);
      couponDiscount = couponResult.couponDiscount;
      couponCode = couponResult.couponCode;
    } catch (err) {
      couponWarning = err.message;
      couponCode = '';
      cartDoc.couponCode = '';
      await cartDoc.save();
    }
  } else if (itemsSubtotal === 0 && couponCode) {
    couponCode = '';
    cartDoc.couponCode = '';
    await cartDoc.save();
  }

  const discountedSubtotal = Math.max(0, itemsSubtotal - couponDiscount);
  const shippingCharge =
    discountedSubtotal === 0 || discountedSubtotal >= settings.freeShippingThreshold
      ? 0
      : Number(settings.shippingCharge || 0);
  const totalAmount = discountedSubtotal + shippingCharge;
  const amountToFreeShipping = Math.max(
    0,
    settings.freeShippingThreshold - discountedSubtotal
  );

  return {
    items: formattedItems,
    couponCode,
    couponWarning,
    pricing: {
      itemsOriginalTotal,
      itemsSubtotal,
      productDiscount,
      couponDiscount,
      shippingCharge,
      totalAmount,
      freeShippingThreshold: settings.freeShippingThreshold,
      amountToFreeShipping,
    },
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const data = await formatCartResponse(cart);

  res.json({
    success: true,
    cart: data,
  });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, size = '', color = '' } = req.body;

  const product = await Product.findOne({
    _id: productId,
    isPublished: true,
    isArchived: false,
  });

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (product.stock < 1) {
    throw new ApiError(400, `"${product.name}" is currently out of stock`);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  const existingItem = cart.items.find(
    (item) =>
      String(item.product) === String(productId) &&
      (item.size || '') === size &&
      (item.color || '') === color
  );

  const nextQty = (existingItem ? existingItem.quantity : 0) + quantity;
  if (nextQty > product.stock) {
    throw new ApiError(
      400,
      `Only ${product.stock} unit(s) of "${product.name}" available in stock`
    );
  }

  if (existingItem) {
    existingItem.quantity = nextQty;
  } else {
    cart.items.push({ product: product._id, quantity, size, color });
  }

  await cart.save();
  const data = await formatCartResponse(cart);

  res.status(201).json({
    success: true,
    message: 'Added to cart',
    cart: data,
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Cart not found');
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new ApiError(404, 'Cart item not found');
  }

  if (quantity === 0) {
    item.deleteOne();
  } else {
    const product = await Product.findById(item.product);
    if (!product || !product.isPublished || product.isArchived) {
      item.deleteOne();
    } else if (quantity > product.stock) {
      throw new ApiError(
        400,
        `Only ${product.stock} unit(s) of "${product.name}" available in stock`
      );
    } else {
      item.quantity = quantity;
    }
  }

  await cart.save();
  const data = await formatCartResponse(cart);

  res.json({
    success: true,
    message: quantity === 0 ? 'Item removed from cart' : 'Cart updated',
    cart: data,
  });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Cart not found');
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new ApiError(404, 'Cart item not found');
  }

  item.deleteOne();
  await cart.save();
  const data = await formatCartResponse(cart);

  res.json({
    success: true,
    message: 'Item removed from cart',
    cart: data,
  });
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const { items } = req.body;
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await Product.find({
    _id: { $in: productIds },
    isPublished: true,
    isArchived: false,
  });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  for (const guestItem of items) {
    const product = productMap.get(String(guestItem.productId));
    if (!product || product.stock < 1) continue;

    const existing = cart.items.find(
      (item) =>
        String(item.product) === String(guestItem.productId) &&
        (item.size || '') === (guestItem.size || '') &&
        (item.color || '') === (guestItem.color || '')
    );

    if (existing) {
      existing.quantity = Math.min(product.stock, existing.quantity + guestItem.quantity);
    } else {
      cart.items.push({
        product: product._id,
        quantity: Math.min(product.stock, guestItem.quantity),
        size: guestItem.size || '',
        color: guestItem.color || '',
      });
    }
  }

  await cart.save();
  const data = await formatCartResponse(cart);

  res.json({
    success: true,
    message: 'Cart synced',
    cart: data,
  });
});

export const applyCouponToCart = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Add items to your cart before applying a coupon');
  }

  const currentData = await formatCartResponse(cart);
  const result = await validateAndComputeCoupon(code, currentData.pricing.itemsSubtotal);

  cart.couponCode = result.couponCode;
  await cart.save();
  const updated = await formatCartResponse(cart);

  res.json({
    success: true,
    message: `Coupon "${result.couponCode}" applied`,
    cart: updated,
  });
});

export const removeCouponFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.couponCode = '';
    await cart.save();
  }
  const updated = await formatCartResponse(cart);

  res.json({
    success: true,
    message: 'Coupon removed',
    cart: updated,
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { items: [], couponCode: '' },
    { upsert: true }
  );

  const data = await formatCartResponse(null);
  res.json({
    success: true,
    message: 'Cart cleared',
    cart: data,
  });
});
