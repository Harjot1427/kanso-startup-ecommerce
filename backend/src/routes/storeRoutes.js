import { Router } from 'express';
import {
  getPublicStoreData,
  submitContactMessage,
  subscribeNewsletter,
} from '../controllers/storeController.js';
import { validate } from '../middleware/validateMiddleware.js';
import { contactSchema, newsletterSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', getPublicStoreData);
router.post('/newsletter', validate(newsletterSchema), subscribeNewsletter);
router.post('/contact', validate(contactSchema), submitContactMessage);

export default router;
