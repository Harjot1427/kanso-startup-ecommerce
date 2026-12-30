import Banner from '../models/Banner.js';
import Review from '../models/Review.js';
import StoreSettings from '../models/StoreSettings.js';
import { ContactMessage, NewsletterSubscriber } from '../models/Engagement.js';
import asyncHandler from '../utils/asyncHandler.js';
import { env } from '../config/env.js';
import { isRazorpayConfigured } from '../config/razorpay.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

export const getPublicStoreData = asyncHandler(async (_req, res) => {
  const [settings, banners, testimonials] = await Promise.all([
    StoreSettings.getOrCreate(),
    Banner.find({ isActive: true }).sort({ placement: 1, sortOrder: 1, createdAt: -1 }).lean(),
    Review.find({ rating: { $gte: 4 } })
      .sort({ isFeaturedTestimonial: -1, rating: -1, createdAt: -1 })
      .limit(6)
      .populate('user', 'name avatar')
      .populate('product', 'name slug')
      .lean(),
  ]);

  const razorpayEnabled = isRazorpayConfigured();
  res.json({
    success: true,
    settings,
    banners,
    testimonials,
    capabilities: {
      razorpayEnabled,
      sandboxAvailable: !env.isProd && !razorpayEnabled,
      cloudinaryEnabled: isCloudinaryConfigured(),
    },
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const existing = await NewsletterSubscriber.findOne({ email });

  if (existing && existing.isSubscribed) {
    return res.json({
      success: true,
      message: 'You are already subscribed to our journal and new-release updates.',
    });
  }

  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { email, isSubscribed: true },
    { upsert: true, new: true }
  );

  res.status(201).json({
    success: true,
    message: 'Welcome! You have been subscribed to Kanso Studio updates.',
  });
});

export const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  await ContactMessage.create({ name, email, subject, message });

  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out. Our team will respond within 1 business day.',
  });
});
