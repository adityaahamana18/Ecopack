import { Router } from 'express';
import {
  createQuotation,
  getQuotation,
  listQuotations,
} from '../controllers/quotation.controller.js';
import { authenticate, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const quotationRouter = Router();

quotationRouter.use(authenticate, requireRole('customer'));
quotationRouter.get('/', asyncHandler(listQuotations));
quotationRouter.post('/', asyncHandler(createQuotation));
quotationRouter.get('/:quotationNumber', asyncHandler(getQuotation));

export default quotationRouter;
