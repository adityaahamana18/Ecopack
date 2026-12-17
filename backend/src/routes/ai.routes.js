import { Router } from 'express';
import { createPackagingRecommendation } from '../controllers/ai.controller.js';
import { authenticate, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const aiRouter = Router();

aiRouter.post(
  '/recommendations',
  authenticate,
  requireRole('customer'),
  asyncHandler(createPackagingRecommendation),
);

export default aiRouter;
