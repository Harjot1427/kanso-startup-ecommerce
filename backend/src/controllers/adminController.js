import Banner from '../models/Banner.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import { ContactMessage } from '../models/Engagement.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { deleteFromCloudinary, uploadBufferToCloudinary } from '../config/cloudinary.js';
import { restoreStockForOrder } from '../services/stockService.js';
import { generateUniqueSlug } from '../utils/slugify.js';

export const uploadImages = asyncHandler(async (req, res) => {
  const folder = req.query.folder || 'kanso-studio/uploads';
  const files = req.files || (req.file ? [req.file] : []);

  if (!files || files.length === 0) {
    throw new ApiError(400, 'Please select at least one image file to upload');
  }

  const uploaded = await Promise.all(
    files.map((file) => uploadBufferToCloudinary(file.buffer, folder))
  );

  res.status(201).json({
    success: true,
    images: uploaded,
  });
});

export const getDashboardOverview = asyncHandler(async (_req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    revenueAgg,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    totalCustomers,
    totalProducts,
    lowStockProducts,
    recentOrders,
    monthlySalesAgg,
  ] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: 'cancelled' },
          $or: [{ paymentStatus: 'paid' }, { orderStatus: 'delivered' }],
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: '$pricing.totalAmount' } } },
    ]),
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: { $in: ['pending', 'confirmed', 'processing'] } }),
    Order.countDocuments({ orderStatus: 'delivered' }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isArchived: false }),
    Product.find({
      isArchived: false,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .select('name slug stock lowStockThreshold images price')
      .populate('category', 'name')
      .sort({ stock: 1 })
      .limit(10)
      .lean(),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('user', 'name email')
      .lean(),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
          orderStatus: { $ne: 'cancelled' },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$paymentStatus', 'paid'] },
                    { $eq: ['$orderStatus', 'delivered'] },
                  ],
                },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);

  // Build continuous 6-month chart series
  const monthlyMap = new Map(
    monthlySalesAgg.map((m) => [`${m._id.year}-${m._id.month}`, m])
  );
  const monthlySales = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    const entry = monthlyMap.get(key);
    monthlySales.push({
      label: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      revenue: entry?.revenue || 0,
      orders: entry?.orders || 0,
    });
  }

  res.json({
    success: true,
    stats: {
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      totalCustomers,
      totalProducts,
    },
    lowStockProducts,
    recentOrders,
    monthlySales,
  });
});

// ======================== PRODUCT MANAGEMENT ========================
export const getAdminProducts = asyncHandler(async (req, res) => {
  const { search = '', category = '', status = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));

  const filter = {};
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { sku: regex }];
  }
  if (category) filter.category = category;
  if (status === 'published') {
    filter.isPublished = true;
    filter.isArchived = false;
  } else if (status === 'hidden') {
    filter.isPublished = false;
    filter.isArchived = false;
  } else if (status === 'archived') {
    filter.isArchived = true;
  } else if (status === 'low_stock') {
    filter.isArchived = false;
    filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean({ virtuals: true }),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  const slug = await generateUniqueSlug(Product, payload.slug || payload.name);

  if (payload.discountPrice === '' || payload.discountPrice === undefined) {
    payload.discountPrice = null;
  } else if (payload.discountPrice !== null) {
    payload.discountPrice = Number(payload.discountPrice);
  }

  const product = await Product.create({
    ...payload,
    slug,
  });

  await product.populate('category', 'name slug');
  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const updates = { ...req.body };
  if (updates.name && updates.name !== product.name && !updates.slug) {
    updates.slug = await generateUniqueSlug(Product, updates.name, product._id);
  } else if (updates.slug) {
    updates.slug = await generateUniqueSlug(Product, updates.slug, product._id);
  }

  if (updates.discountPrice === '' || updates.discountPrice === undefined) {
    updates.discountPrice = null;
  } else if (updates.discountPrice !== null) {
    updates.discountPrice = Number(updates.discountPrice);
  }

  Object.assign(product, updates);
  await product.save();
  await product.populate('category', 'name slug');

  res.json({
    success: true,
    message: 'Product updated successfully',
    product,
  });
});

export const deleteOrArchiveProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { permanent = 'false' } = req.query;

  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (permanent === 'true') {
    for (const img of product.images || []) {
      if (img.publicId) await deleteFromCloudinary(img.publicId);
    }
    await product.deleteOne();
    return res.json({ success: true, message: 'Product permanently deleted' });
  }

  product.isArchived = !product.isArchived;
  if (product.isArchived) product.isPublished = false;
  await product.save();

  res.json({
    success: true,
    message: product.isArchived ? 'Product archived' : 'Product restored from archive',
    product,
  });
});

// ======================== CATEGORY MANAGEMENT ========================
export const getAdminCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
  const counts = await Product.aggregate([
    { $match: { isArchived: false } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  res.json({
    success: true,
    categories: categories.map((c) => ({
      ...c,
      productCount: countMap.get(String(c._id)) || 0,
    })),
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image, isActive = true, sortOrder = 0 } = req.body;
  const slug = await generateUniqueSlug(Category, name);

  const category = await Category.create({
    name,
    slug,
    description,
    image,
    isActive,
    sortOrder,
  });

  res.status(201).json({
    success: true,
    message: 'Category created',
    category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const updates = { ...req.body };
  if (updates.name && updates.name !== category.name) {
    updates.slug = await generateUniqueSlug(Category, updates.name, category._id);
  }

  Object.assign(category, updates);
  await category.save();

  res.json({
    success: true,
    message: 'Category updated',
    category,
  });
});

export const deleteOrArchiveCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { permanent = 'false' } = req.query;

  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  if (permanent === 'true') {
    const productCount = await Product.countDocuments({ category: category._id });
    if (productCount > 0) {
      throw new ApiError(
        400,
        `Cannot permanently delete "${category.name}" because ${productCount} product(s) belong to it. Archive it instead.`
      );
    }
    if (category.image?.publicId) await deleteFromCloudinary(category.image.publicId);
    await category.deleteOne();
    return res.json({ success: true, message: 'Category permanently deleted' });
  }

  category.isArchived = !category.isArchived;
  if (category.isArchived) category.isActive = false;
  await category.save();

  res.json({
    success: true,
    message: category.isArchived ? 'Category archived' : 'Category restored',
    category,
  });
});

// ======================== ORDER MANAGEMENT ========================
export const getAdminOrders = asyncHandler(async (req, res) => {
  const {
    search = '',
    orderStatus = '',
    paymentStatus = '',
    paymentMethod = '',
    page = 1,
    limit = 15,
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));

  const filter = {};
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'shippingAddress.fullName': regex },
      { 'shippingAddress.email': regex },
      { 'shippingAddress.phone': regex },
    ];
  }
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (paymentMethod) filter.paymentMethod = paymentMethod;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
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

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { orderStatus, paymentStatus, note = '' } = req.body;

  const order = await Order.findById(id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const prevStatus = order.orderStatus;

  if (orderStatus) {
    order.orderStatus = orderStatus;
    if (orderStatus === 'shipped' && !order.tracking.shippedAt) {
      order.tracking.shippedAt = new Date();
    }
    if (orderStatus === 'delivered') {
      order.tracking.deliveredAt = new Date();
      if (order.paymentMethod === 'cod' && order.paymentStatus === 'pending') {
        order.paymentStatus = 'paid';
        await Payment.updateOne({ order: order._id }, { status: 'cod_collected' });
      }
    }
    if (orderStatus === 'cancelled' && prevStatus !== 'cancelled') {
      if (order.paymentStatus === 'paid' && order.refund.status === 'none') {
        order.refund = {
          status: 'pending',
          amount: order.pricing.totalAmount,
          notes: 'Refund pending after order cancellation',
        };
      }
      await restoreStockForOrder(order._id);
    }
  }

  if (paymentStatus) {
    order.paymentStatus = paymentStatus;
  }

  order.statusHistory.push({
    status: order.orderStatus,
    note: note || `Order status updated to ${order.orderStatus}`,
  });

  await order.save();

  res.json({
    success: true,
    message: 'Order updated successfully',
    order,
  });
});

export const updateOrderTracking = asyncHandler(async (req, res) => {
  const { courier = '', trackingNumber = '', trackingUrl = '' } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  order.tracking.courier = courier;
  order.tracking.trackingNumber = trackingNumber;
  order.tracking.trackingUrl = trackingUrl;
  if (trackingNumber && ['pending', 'confirmed', 'processing'].includes(order.orderStatus)) {
    order.orderStatus = 'shipped';
    order.tracking.shippedAt = new Date();
    order.statusHistory.push({
      status: 'shipped',
      note: `Shipped via ${courier || 'Courier'} (Tracking: ${trackingNumber})`,
    });
  }

  await order.save();

  res.json({
    success: true,
    message: 'Tracking information updated',
    order,
  });
});

export const resolveCancellationRequest = asyncHandler(async (req, res) => {
  const { decision, adminNote = '' } = req.body; // 'approved' | 'rejected'
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (!['approved', 'rejected'].includes(decision)) {
    throw new ApiError(400, 'Decision must be approved or rejected');
  }

  order.cancellation.status = decision;
  order.cancellation.adminNote = adminNote;
  order.cancellation.resolvedAt = new Date();

  if (decision === 'approved') {
    order.orderStatus = 'cancelled';
    if (order.paymentStatus === 'paid' && order.refund.status === 'none') {
      order.refund = {
        status: 'pending',
        amount: order.pricing.totalAmount,
        notes: adminNote || 'Approved customer cancellation',
      };
    }
    order.statusHistory.push({
      status: 'cancelled',
      note: `Cancellation approved: ${adminNote || 'Approved by admin'}`,
    });
    await order.save();
    await restoreStockForOrder(order._id);
  } else {
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Cancellation request declined: ${adminNote || 'Order already in fulfillment'}`,
    });
    await order.save();
  }

  res.json({
    success: true,
    message: `Cancellation request ${decision}`,
    order,
  });
});

export const recordOrderRefund = asyncHandler(async (req, res) => {
  const { status, amount, referenceId = '', notes = '' } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  order.refund = {
    status,
    amount: amount !== undefined ? Number(amount) : order.pricing.totalAmount,
    referenceId,
    notes,
    refundedAt: status === 'processed' ? new Date() : order.refund?.refundedAt,
  };

  if (status === 'processed') {
    order.paymentStatus = 'refunded';
    await Payment.updateOne({ order: order._id }, { status: 'refunded' });
  }

  order.statusHistory.push({
    status: order.orderStatus,
    note: `Refund status marked as ${status}${referenceId ? ` (Ref: ${referenceId})` : ''}`,
  });

  await order.save();

  res.json({
    success: true,
    message: 'Refund record updated',
    order,
  });
});

// ======================== CUSTOMER MANAGEMENT ========================
export const getAdminCustomers = asyncHandler(async (req, res) => {
  const { search = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));

  const filter = { role: 'customer' };
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const [customers, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  const userIds = customers.map((c) => c._id);
  const orderStats = await Order.aggregate([
    { $match: { user: { $in: userIds }, orderStatus: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$pricing.totalAmount' },
      },
    },
  ]);

  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));

  res.json({
    success: true,
    customers: customers.map((c) => ({
      ...c,
      orderCount: statsMap.get(String(c._id))?.orderCount || 0,
      totalSpent: statsMap.get(String(c._id))?.totalSpent || 0,
    })),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const getCustomerOrders = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id).lean();
  if (!customer) {
    throw new ApiError(404, 'Customer not found');
  }
  const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    customer,
    orders,
  });
});

export const toggleBlockCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id);
  if (!customer || customer.role === 'admin') {
    throw new ApiError(404, 'Customer account not found');
  }

  customer.isBlocked = !customer.isBlocked;
  await customer.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: customer.isBlocked ? 'Customer account blocked' : 'Customer account unblocked',
    customer,
  });
});

// ======================== COUPON MANAGEMENT ========================
export const getAdminCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({
    success: true,
    message: 'Coupon created',
    coupon,
  });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!coupon) {
    throw new ApiError(404, 'Coupon not found');
  }
  res.json({
    success: true,
    message: 'Coupon updated',
    coupon,
  });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) {
    throw new ApiError(404, 'Coupon not found');
  }
  res.json({ success: true, message: 'Coupon deleted' });
});

// ======================== WEBSITE & STORE SETTINGS ========================
export const getAdminSettings = asyncHandler(async (_req, res) => {
  const [settings, banners, messages] = await Promise.all([
    StoreSettings.getOrCreate(),
    Banner.find().sort({ placement: 1, sortOrder: 1, createdAt: -1 }).lean(),
    ContactMessage.find().sort({ createdAt: -1 }).limit(30).lean(),
  ]);
  res.json({
    success: true,
    settings,
    banners,
    messages,
  });
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.getOrCreate();
  Object.assign(settings, req.body);
  await settings.save();

  res.json({
    success: true,
    message: 'Store settings updated',
    settings,
  });
});

export const createBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.create(req.body);
  res.status(201).json({
    success: true,
    message: 'Banner created',
    banner,
  });
});

export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!banner) {
    throw new ApiError(404, 'Banner not found');
  }
  res.json({
    success: true,
    message: 'Banner updated',
    banner,
  });
});

export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) {
    throw new ApiError(404, 'Banner not found');
  }
  if (banner.image?.publicId) {
    await deleteFromCloudinary(banner.image.publicId);
  }
  await banner.deleteOne();
  res.json({ success: true, message: 'Banner deleted' });
});
