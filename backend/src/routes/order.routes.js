import { Router } from 'express';
import {
  createOrder,
  getOrder,
  listOrders,
} from '../controllers/order.controller.js';
import { authenticate, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const orderRouter = Router();

orderRouter.use(authenticate, requireRole('customer'));
orderRouter.get('/', asyncHandler(listOrders));
orderRouter.post('/', asyncHandler(createOrder));
orderRouter.get('/:orderNumber', asyncHandler(getOrder));

export default orderRouter;
