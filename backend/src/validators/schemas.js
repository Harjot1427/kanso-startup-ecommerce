import { z } from 'zod';

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Invalid email address').toLowerCase(),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(100),
    phone: z.string().trim().max(20).optional().default(''),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Invalid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Invalid email address').toLowerCase(),
  }),
});

export const resetPasswordSchema = z.object({
  params: z.object({
    token: z.string().min(10, 'Invalid reset token'),
  }),
  body: z.object({
    password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z.string().trim().max(20).optional(),
    avatarUrl: z.string().trim().url().or(z.literal('')).optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
  }),
});

export const addressSchema = z.object({
  body: z.object({
    label: z.string().trim().max(40).optional().default('Home'),
    fullName: z.string().trim().min(2, 'Full name is required').max(80),
    phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
    addressLine1: z.string().trim().min(4, 'Address line 1 is required').max(200),
    addressLine2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2, 'City is required').max(80),
    state: z.string().trim().min(2, 'State is required').max(80),
    postalCode: z.string().trim().min(4, 'Postal code is required').max(20),
    country: z.string().trim().min(2).max(60).optional().default('India'),
    isDefault: z.boolean().optional().default(false),
  }),
});

export const cartItemSchema = z.object({
  body: z.object({
    productId: objectIdString,
    quantity: z.number().int().min(1).max(50).default(1),
    size: z.string().trim().max(40).optional().default(''),
    color: z.string().trim().max(40).optional().default(''),
  }),
});

export const updateCartItemSchema = z.object({
  params: z.object({
    itemId: objectIdString,
  }),
  body: z.object({
    quantity: z.number().int().min(0).max(50),
  }),
});

export const mergeCartSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: objectIdString,
          quantity: z.number().int().min(1).max(50),
          size: z.string().trim().max(40).optional().default(''),
          color: z.string().trim().max(40).optional().default(''),
        })
      )
      .max(50),
  }),
});

export const couponValidateSchema = z.object({
  body: z.object({
    code: z.string().trim().min(2, 'Coupon code is required').max(32),
    itemsSubtotal: z.number().min(0).optional(),
  }),
});

export const createOrderSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2).max(80),
      email: z.string().trim().email().toLowerCase(),
      phone: z.string().trim().min(7).max(20),
      addressLine1: z.string().trim().min(4).max(200),
      addressLine2: z.string().trim().max(200).optional().default(''),
      city: z.string().trim().min(2).max(80),
      state: z.string().trim().min(2).max(80),
      postalCode: z.string().trim().min(4).max(20),
      country: z.string().trim().min(2).max(60).optional().default('India'),
    }),
    paymentMethod: z.enum(['razorpay', 'upi', 'card', 'netbanking', 'wallet', 'cod']),
    couponCode: z.string().trim().max(32).optional().default(''),
    idempotencyKey: z.string().trim().max(120).optional(),
    saveAddress: z.boolean().optional().default(false),
    notes: z.string().trim().max(500).optional().default(''),
    buyNowItem: z
      .object({
        productId: objectIdString,
        quantity: z.number().int().min(1).max(50),
        size: z.string().trim().max(40).optional().default(''),
        color: z.string().trim().max(40).optional().default(''),
      })
      .optional(),
  }),
});

export const verifyRazorpaySchema = z.object({
  body: z.object({
    orderId: objectIdString,
    razorpayOrderId: z.string().min(4),
    razorpayPaymentId: z.string().min(4),
    razorpaySignature: z.string().min(8),
  }),
});

export const reviewSchema = z.object({
  body: z.object({
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().max(120).optional().default(''),
    comment: z.string().trim().min(5, 'Review must be at least 5 characters').max(1200),
  }),
});

export const newsletterSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  }),
});

export const contactSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().toLowerCase(),
    subject: z.string().trim().min(3).max(140),
    message: z.string().trim().min(10).max(2000),
  }),
});
