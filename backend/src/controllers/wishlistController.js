import Product from '../models/Product.js';
import Wishlist from '../models/Wishlist.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const getPopulatedWishlist = async (userId) => {
  const wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    match: { isPublished: true, isArchived: false },
    populate: { path: 'category', select: 'name slug' },
  });
  return wishlist ? wishlist.products : [];
};

export const getWishlist = asyncHandler(async (req, res) => {
  const products = await getPopulatedWishlist(req.user._id);
  res.json({
    success: true,
    products,
  });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findOne({
    _id: productId,
    isPublished: true,
    isArchived: false,
  });

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [product._id] });
    const products = await getPopulatedWishlist(req.user._id);
    return res.json({
      success: true,
      added: true,
      message: 'Added to wishlist',
      products,
    });
  }

  const idx = wishlist.products.findIndex((id) => String(id) === String(productId));
  let added = false;
  if (idx > -1) {
    wishlist.products.splice(idx, 1);
  } else {
    wishlist.products.push(product._id);
    added = true;
  }

  await wishlist.save();
  const products = await getPopulatedWishlist(req.user._id);

  res.json({
    success: true,
    added,
    message: added ? 'Added to wishlist' : 'Removed from wishlist',
    products,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: productId } }
  );
  const products = await getPopulatedWishlist(req.user._id);

  res.json({
    success: true,
    message: 'Removed from wishlist',
    products,
  });
});
