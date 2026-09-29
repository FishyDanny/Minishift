import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { Role } from '../../../shared/types/user.types';
import express from 'express';
import {
  getMyRoster,
  createNewRoster,
  updateRoster,
  getMyRosterFromId,
  deleteRoster,
  previewPublish,
  publishWeek,
} from '../controllers/roster.controller';
import { asyncHandler } from '../middleware/error.middleware';
import { AuthRequest } from '../types/auth-request';

const router = express.Router();

router.get(
  '/my-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getMyRoster,
);
router.get(
  '/my-roster-from-id',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getMyRosterFromId,
);
router.post(
  '/my-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  createNewRoster,
);
router.patch(
  '/my-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  updateRoster,
);
router.delete(
  '/my-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteRoster,
);

// Publishing a week. The preview is a read, so it clears the same gates as
// reading the roster; publishing writes, and is a manager-or-above action.
router.get(
  '/publish-preview',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  asyncHandler<AuthRequest>(previewPublish),
);
router.post(
  '/publish',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  asyncHandler<AuthRequest>(publishWeek),
);

export default router;
