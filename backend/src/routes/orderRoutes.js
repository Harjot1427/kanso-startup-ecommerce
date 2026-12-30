import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  downloadInvoice,
  getMyOrders,
  getOrderDetails,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createOrderSchema } from '../validators/schemas.js';

const router = Router();

router.use(protect);
router.post('/', validate(createOrderSchema), createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id/invoice', downloadInvoice);
router.post('/:id/cancel', cancelMyOrder);
router.get('/:idOrNumber', getOrderDetails);

export default router;
