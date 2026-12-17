import { Router } from 'express';
import {
  categories,
  createProduct,
  dashboard,
  deactivateProduct,
  getQuotation,
  inventory,
  listOrders,
  listProducts,
  listQuotations,
  updateInventory,
  updateOrderStatus,
  updateProduct,
  updateQuotationStatus,
} from '../controllers/admin.controller.js';
import { getAdminAccess } from '../controllers/admin-auth.controller.js';
import { authenticate, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const adminRouter = Router();

adminRouter.use(authenticate, requireRole('admin'));
adminRouter.get('/access', getAdminAccess);
adminRouter.get('/dashboard', asyncHandler(dashboard));
adminRouter.get('/products/categories', asyncHandler(categories));
adminRouter.get('/products', asyncHandler(listProducts));
adminRouter.post('/products', asyncHandler(createProduct));
adminRouter.patch('/products/:id/inventory', asyncHandler(updateInventory));
adminRouter.patch('/products/:id', asyncHandler(updateProduct));
adminRouter.delete('/products/:id', asyncHandler(deactivateProduct));
adminRouter.get('/orders', asyncHandler(listOrders));
adminRouter.patch('/orders/:orderNumber/status', asyncHandler(updateOrderStatus));
adminRouter.get('/quotations', asyncHandler(listQuotations));
adminRouter.get('/quotations/:quotationNumber', asyncHandler(getQuotation));
adminRouter.patch('/quotations/:quotationNumber/status', asyncHandler(updateQuotationStatus));
adminRouter.get('/inventory', asyncHandler(inventory));

export default adminRouter;
