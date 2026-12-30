import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [160, 'Product name cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: [280, 'Short description cannot exceed 280 characters'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: [0, 'Discount price cannot be negative'],
      validate: {
        validator(val) {
          if (val === null || val === undefined) return true;
          return val < this.price;
        },
        message: 'Discount price must be lower than original price',
      },
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        alt: { type: String, default: '' },
      },
    ],
    variants: {
      sizes: [{ type: String, trim: true }],
      colors: [
        {
          name: { type: String, trim: true, required: true },
          hex: { type: String, trim: true, default: '#1C1917' },
        },
      ],
    },
    highlights: [{ type: String, trim: true }],
    tags: [{ type: String, trim: true, lowercase: true }],
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    ratingsAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('effectivePrice').get(function effectivePrice() {
  if (this.discountPrice !== null && this.discountPrice !== undefined && this.discountPrice < this.price) {
    return this.discountPrice;
  }
  return this.price;
});

productSchema.virtual('discountPercentage').get(function discountPercentage() {
  if (
    this.discountPrice !== null &&
    this.discountPrice !== undefined &&
    this.price > 0 &&
    this.discountPrice < this.price
  ) {
    return Math.round(((this.price - this.discountPrice) / this.price) * 100);
  }
  return 0;
});

productSchema.index({ category: 1, isPublished: 1, isArchived: 1 });
productSchema.index({ isFeatured: 1, isPublished: 1, isArchived: 1 });
productSchema.index({ soldCount: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ price: 1 });
productSchema.index({ stock: 1 });
productSchema.index({
  name: 'text',
  shortDescription: 'text',
  description: 'text',
  tags: 'text',
});

const Product = mongoose.model('Product', productSchema);
export default Product;
