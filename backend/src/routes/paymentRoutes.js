import { Router } from 'express';
import {
  handleRazorpayWebhook,
  recordRazorpayFailure,
  retryRazorpayPayment,
  verifyRazorpayPayment,
  verifySandboxPayment,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { verifyRazorpaySchema } from '../validators/schemas.js';

const router = Router();

router.post('/razorpay/webhook', handleRazorpayWebhook);
router.post('/razorpay/verify', protect, validate(verifyRazorpaySchema), verifyRazorpayPayment);
router.post('/razorpay/failure', protect, recordRazorpayFailure);
router.post('/razorpay/retry/:orderId', protect, retryRazorpayPayment);
router.post('/sandbox/verify', protect, verifySandboxPayment);

export default router;
