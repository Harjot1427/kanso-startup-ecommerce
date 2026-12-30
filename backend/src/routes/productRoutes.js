import { Router } from 'express';
import {
  createOrUpdateReview,
  deleteMyReview,
  getProductBySlug,
  getProducts,
} from '../controllers/productController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { reviewSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', getProducts);
router.get('/:slugOrId', getProductBySlug);
router.post('/:slugOrId/reviews', protect, validate(reviewSchema), createOrUpdateReview);
router.delete('/reviews/:reviewId', protect, deleteMyReview);

export default router;
