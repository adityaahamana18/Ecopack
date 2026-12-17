import { Router } from 'express';
import {
  getProductBySlug,
  getProductCategories,
  listProducts,
} from '../controllers/product.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const productRouter = Router();

productRouter.get('/', asyncHandler(listProducts));
productRouter.get('/categories', asyncHandler(getProductCategories));
productRouter.get('/:slug', asyncHandler(getProductBySlug));

export default productRouter;
