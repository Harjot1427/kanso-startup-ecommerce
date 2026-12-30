import { Router } from 'express';
import { getActivePromos, validateCoupon } from '../controllers/couponController.js';
import { validate } from '../middleware/validateMiddleware.js';
import { couponValidateSchema } from '../validators/schemas.js';

const router = Router();

router.get('/promos', getActivePromos);
router.post('/validate', validate(couponValidateSchema), validateCoupon);

export default router;
