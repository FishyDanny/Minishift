import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { Role } from '../../../shared/types/user.types';
import type { AuthRequest } from '../types/auth-request';
import {
  exportShiftEvents,
  listShiftEvents,
} from '../controllers/audit.controller';

/**
 * The shift audit trail (#4), read-only. Managers and the owner only: it
 * names who did what to whose shifts. Session auth only, like /roster-week.
 * There is no route that writes, changes or deletes an event.
 */
const router = Router();
const readers = [Role.Manager, Role.Admin];

router.get(
  '/shift-events',
  requireAuth,
  requireActiveSubscription,
  requireRole(...readers),
  asyncHandler<AuthRequest>(listShiftEvents),
);
router.get(
  '/shift-events/export',
  requireAuth,
  requireActiveSubscription,
  requireRole(...readers),
  asyncHandler<AuthRequest>(exportShiftEvents),
);

export default router;
