import { Router } from 'express';
import {
  handleCreateApiKey,
  handleListApiKeys,
  handleRevokeApiKey,
} from '../controllers/api-key.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { Role } from '../../../shared/types/user.types';

const router = Router();

// API key management routes — session auth only (Admin)
router.post(
  '/',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Admin),
  handleCreateApiKey,
);

router.get(
  '/',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Admin),
  handleListApiKeys,
);

router.delete(
  '/:id',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Admin),
  handleRevokeApiKey,
);

export default router;
