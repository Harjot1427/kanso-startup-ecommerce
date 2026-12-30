import { Router } from 'express';
import {
  getWishlist,
  removeFromWishlist,
  toggleWishlist,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/', getWishlist);
router.post('/toggle/:productId', toggleWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
