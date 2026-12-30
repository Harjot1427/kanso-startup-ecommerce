import { Router } from 'express';
import {
  addToCart,
  applyCouponToCart,
  clearCart,
  getCart,
  mergeGuestCart,
  removeCartItem,
  removeCouponFromCart,
  updateCartItem,
} from '../controllers/cartController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  cartItemSchema,
  couponValidateSchema,
  mergeCartSchema,
  updateCartItemSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);
router.get('/', getCart);
router.post('/items', validate(cartItemSchema), addToCart);
router.put('/items/:itemId', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:itemId', removeCartItem);
router.post('/merge', validate(mergeCartSchema), mergeGuestCart);
router.post('/coupon', validate(couponValidateSchema), applyCouponToCart);
router.delete('/coupon', removeCouponFromCart);
router.delete('/', clearCart);

export default router;
