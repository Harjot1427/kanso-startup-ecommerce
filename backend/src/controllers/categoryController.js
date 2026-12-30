import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getPublicCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: true, isArchived: false })
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const counts = await Product.aggregate([
    { $match: { isPublished: true, isArchived: false } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    slug: req.params.slug,
    isActive: true,
    isArchived: false,
  }).lean();

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  res.json({
    success: true,
    category,
  });
});
