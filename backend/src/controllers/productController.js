import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    minPrice,
    maxPrice,
    inStock,
    featured,
    onSale,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const activeCategories = await Category.find({ isActive: true, isArchived: false })
    .select('_id')
    .lean();
  const activeCategoryIds = activeCategories.map((c) => c._id);

  const filter = {
    isPublished: true,
    isArchived: false,
    category: { $in: activeCategoryIds },
  };

  if (search && search.trim()) {
    const safeRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { name: safeRegex },
      { shortDescription: safeRegex },
      { tags: safeRegex },
    ];
  }

  if (category && category.trim()) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = new mongoose.Types.ObjectId(category);
    } else {
      const catDoc = await Category.findOne({
        slug: category.trim().toLowerCase(),
        isActive: true,
        isArchived: false,
      }).lean();
      if (!catDoc) {
        return res.json({
          success: true,
          products: [],
          pagination: { page: pageNum, limit: limitNum, total: 0, totalPages: 0 },
        });
      }
      filter.category = catDoc._id;
    }
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  if (onSale === 'true') {
    filter.discountPrice = { $ne: null };
    filter.$expr = { $lt: ['$discountPrice', '$price'] };
  }

  const effectivePriceExpr = {
    $cond: [
      {
        $and: [
          { $ne: ['$discountPrice', null] },
          { $lt: ['$discountPrice', '$price'] },
        ],
      },
      '$discountPrice',
      '$price',
    ],
  };

  const priceConditions = [];
  if (minPrice !== undefined && minPrice !== '') {
    priceConditions.push({ $gte: [effectivePriceExpr, Number(minPrice)] });
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    priceConditions.push({ $lte: [effectivePriceExpr, Number(maxPrice)] });
  }
  if (priceConditions.length > 0) {
    filter.$expr = filter.$expr
      ? { $and: [filter.$expr, ...priceConditions] }
      : { $and: priceConditions };
  }

  let sortStage = { createdAt: -1 };
  switch (sort) {
    case 'price_asc':
      sortStage = { effectivePrice: 1, createdAt: -1 };
      break;
    case 'price_desc':
      sortStage = { effectivePrice: -1, createdAt: -1 };
      break;
    case 'popular':
      sortStage = { soldCount: -1, ratingsAverage: -1 };
      break;
    case 'rating':
      sortStage = { ratingsAverage: -1, ratingsCount: -1 };
      break;
    case 'newest':
    default:
      sortStage = { createdAt: -1 };
  }

  const pipeline = [
    { $match: filter },
    {
      $addFields: {
        effectivePrice: effectivePriceExpr,
        discountPercentage: {
          $cond: [
            {
              $and: [
                { $ne: ['$discountPrice', null] },
                { $gt: ['$price', 0] },
                { $lt: ['$discountPrice', '$price'] },
              ],
            },
            {
              $round: [
                {
                  $multiply: [
                    { $divide: [{ $subtract: ['$price', '$discountPrice'] }, '$price'] },
                    100,
                  ],
                },
                0,
              ],
            },
            0,
          ],
        },
      },
    },
    { $sort: sortStage },
    {
      $facet: {
        data: [
          { $skip: skip },
          { $limit: limitNum },
          {
            $lookup: {
              from: 'categories',
              localField: 'category',
              foreignField: '_id',
              as: 'category',
            },
          },
          { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        ],
        meta: [{ $count: 'total' }],
      },
    },
  ];

  const [result] = await Product.aggregate(pipeline);
  const products = result?.data || [];
  const total = result?.meta?.[0]?.total || 0;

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

export const getProductBySlug = asyncHandler(async (req, res) => {
  const { slugOrId } = req.params;
  const query = mongoose.Types.ObjectId.isValid(slugOrId)
    ? { _id: slugOrId, isPublished: true, isArchived: false }
    : { slug: slugOrId.toLowerCase(), isPublished: true, isArchived: false };

  const product = await Product.findOne(query).populate('category', 'name slug').lean({ virtuals: true });

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const effectivePrice =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const discountPercentage =
    product.price > 0 && effectivePrice < product.price
      ? Math.round(((product.price - effectivePrice) / product.price) * 100)
      : 0;

  const [reviews, relatedProducts] = await Promise.all([
    Review.find({ product: product._id })
      .sort({ createdAt: -1 })
      .populate('user', 'name avatar')
      .lean(),
    Product.find({
      category: product.category?._id || product.category,
      _id: { $ne: product._id },
      isPublished: true,
      isArchived: false,
    })
      .sort({ soldCount: -1, createdAt: -1 })
      .limit(4)
      .populate('category', 'name slug'),
  ]);

  res.json({
    success: true,
    product: {
      ...product,
      effectivePrice,
      discountPercentage,
    },
    reviews,
    relatedProducts,
  });
});

export const createOrUpdateReview = asyncHandler(async (req, res) => {
  const { slugOrId } = req.params;
  const { rating, title, comment } = req.body;

  const product = mongoose.Types.ObjectId.isValid(slugOrId)
    ? await Product.findById(slugOrId)
    : await Product.findOne({ slug: slugOrId.toLowerCase() });

  if (!product || product.isArchived || !product.isPublished) {
    throw new ApiError(404, 'Product not found');
  }

  const verifiedOrder = await Order.findOne({
    user: req.user._id,
    'items.product': product._id,
    orderStatus: { $in: ['confirmed', 'processing', 'shipped', 'delivered'] },
  })
    .select('_id')
    .lean();

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    {
      product: product._id,
      user: req.user._id,
      rating,
      title,
      comment,
      isVerifiedPurchase: Boolean(verifiedOrder),
    },
    { upsert: true, new: true, runValidators: true }
  ).populate('user', 'name avatar');

  await Review.recalculateProductRating(product._id);

  res.status(201).json({
    success: true,
    message: 'Review saved',
    review,
  });
});

export const deleteMyReview = asyncHandler(async (req, res) => {
  const { reviewId } = req.params;
  const review = await Review.findOne({ _id: reviewId, user: req.user._id });
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }
  const productId = review.product;
  await review.deleteOne();
  await Review.recalculateProductRating(productId);

  res.json({
    success: true,
    message: 'Review deleted',
  });
});
