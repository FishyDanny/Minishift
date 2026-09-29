import { Router } from 'express';
import {
  getStatus,
  loadSample,
  clearSample,
} from '../controllers/getting-started.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { AuthRequest } from '../types/auth-request';

const router = Router();

// Deliberately not behind requireActiveSubscription. The checklist is what an
// expired trial sees on the dashboard, and gating it would replace the one
// screen that explains what to do next with a 402.
router.get('/status', requireApiAuth, asyncHandler<AuthRequest>(getStatus));

router.post(
  '/sample-data',
  requireApiAuth,
  asyncHandler<AuthRequest>(loadSample),
);
router.delete(
  '/sample-data',
  requireApiAuth,
  asyncHandler<AuthRequest>(clearSample),
);

export default router;
