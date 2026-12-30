import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true,
      maxlength: 140,
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    badgeText: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    image: {
      url: { type: String, required: [true, 'Banner image is required'] },
      publicId: { type: String, default: '' },
    },
    ctaText: {
      type: String,
      trim: true,
      default: 'Shop Now',
      maxlength: 40,
    },
    ctaLink: {
      type: String,
      trim: true,
      default: '/shop',
    },
    placement: {
      type: String,
      enum: ['hero', 'promo'],
      default: 'hero',
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

bannerSchema.index({ placement: 1, isActive: 1, sortOrder: 1 });

const Banner = mongoose.model('Banner', bannerSchema);
export default Banner;
