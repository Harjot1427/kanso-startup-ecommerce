import { Router } from 'express';
import {
  createBanner,
  createCategory,
  createCoupon,
  createProduct,
  deleteBanner,
  deleteCoupon,
  deleteOrArchiveCategory,
  deleteOrArchiveProduct,
  getAdminCategories,
  getAdminCoupons,
  getAdminCustomers,
  getAdminOrders,
  getAdminProducts,
  getAdminSettings,
  getCustomerOrders,
  getDashboardOverview,
  recordOrderRefund,
  resolveCancellationRequest,
  toggleBlockCustomer,
  updateAdminSettings,
  updateBanner,
  updateCategory,
  updateCoupon,
  updateOrderStatus,
  updateOrderTracking,
  updateProduct,
  uploadImages,
} from '../controllers/adminController.js';
import { downloadInvoice, getOrderDetails } from '../controllers/orderController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/overview', getDashboardOverview);
router.post('/upload', upload.array('images', 8), uploadImages);

// Products
router.get('/products', getAdminProducts);
router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteOrArchiveProduct);

// Categories
router.get('/categories', getAdminCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteOrArchiveCategory);

// Orders
router.get('/orders', getAdminOrders);
router.get('/orders/:idOrNumber', getOrderDetails);
router.get('/orders/:id/invoice', downloadInvoice);
router.patch('/orders/:id/status', updateOrderStatus);
router.patch('/orders/:id/tracking', updateOrderTracking);
router.patch('/orders/:id/cancellation', resolveCancellationRequest);
router.patch('/orders/:id/refund', recordOrderRefund);

// Customers
router.get('/customers', getAdminCustomers);
router.get('/customers/:id/orders', getCustomerOrders);
router.patch('/customers/:id/block', toggleBlockCustomer);

// Coupons
router.get('/coupons', getAdminCoupons);
router.post('/coupons', createCoupon);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

// Website settings & banners
router.get('/settings', getAdminSettings);
router.put('/settings', updateAdminSettings);
router.post('/banners', createBanner);
router.put('/banners/:id', updateBanner);
router.delete('/banners/:id', deleteBanner);

export default router;
