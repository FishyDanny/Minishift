import { requireAuth } from '../middleware/auth.middleware';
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
} from '../controllers/roster.controller';

const router = express.Router();

router.get(
  '/my-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getMyRoster,
);
router.get(
  '/my-roster-from-id',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getMyRosterFromId,
);
router.post(
  '/my-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  createNewRoster,
);
router.patch(
  '/my-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  updateRoster,
);
router.delete(
  '/my-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteRoster,
);

export default router;
