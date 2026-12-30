import { Router } from 'express';
import {
  addAddress,
  changePassword,
  deleteAddress,
  updateAddress,
  updateProfile,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  addressSchema,
  changePasswordSchema,
  updateProfileSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);
router.put('/profile', validate(updateProfileSchema), updateProfile);
router.put('/password', validate(changePasswordSchema), changePassword);
router.post('/addresses', validate(addressSchema), addAddress);
router.put('/addresses/:addressId', validate(addressSchema), updateAddress);
router.delete('/addresses/:addressId', deleteAddress);

export default router;
