import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      unique: true,
      default: 'default',
    },
    storeName: {
      type: String,
      required: true,
      trim: true,
      default: 'Kanso Studio',
    },
    tagline: {
      type: String,
      trim: true,
      default: 'Thoughtful objects for slow, intentional living',
    },
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    announcementText: {
      type: String,
      trim: true,
      default: 'Complimentary shipping above ₹1,999 · Use WELCOME10 for 10% off your first order',
    },
    contactEmail: {
      type: String,
      trim: true,
      default: 'hello@kansostudio.com',
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '+91 98765 43210',
    },
    address: {
      type: String,
      trim: true,
      default: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    },
    supportHours: {
      type: String,
      trim: true,
      default: 'Mon – Sat · 10:00 AM – 6:30 PM IST',
    },
    socialLinks: {
      instagram: { type: String, trim: true, default: 'https://instagram.com' },
      facebook: { type: String, trim: true, default: 'https://facebook.com' },
      twitter: { type: String, trim: true, default: 'https://x.com' },
      youtube: { type: String, trim: true, default: 'https://youtube.com' },
      pinterest: { type: String, trim: true, default: 'https://pinterest.com' },
    },
    shippingCharge: {
      type: Number,
      default: 99,
      min: 0,
    },
    freeShippingThreshold: {
      type: Number,
      default: 1999,
      min: 0,
    },
    codEnabled: {
      type: Boolean,
      default: true,
    },
    currencyCode: {
      type: String,
      default: 'INR',
    },
    currencySymbol: {
      type: String,
      default: '₹',
    },
    featuredProductIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
  },
  {
    timestamps: true,
  }
);

storeSettingsSchema.statics.getOrCreate = async function getOrCreate() {
  let settings = await this.findOne({ singletonKey: 'default' });
  if (!settings) {
    settings = await this.create({ singletonKey: 'default' });
  }
  return settings;
};

const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
export default StoreSettings;
