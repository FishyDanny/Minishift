import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { Role } from '../../../shared/types/user.types';
import { AuthRequest } from '../types/auth-request';
import {
  getRosterRange,
  createRosterShift,
} from '../controllers/roster-week.controller';

/**
 * The roster page's reads and writes, scoped to the signed-in user's company.
 *
 * Session auth only: these act for a person (created_by, published_by), and
 * the company is taken from that person's profile. Team leaders can read the
 * week, matching the client's route guard; writes stay with managers and the
 * owner, matching the rest of the roster API.
 */
const router = Router();

const readers = [Role.TeamLeader, Role.Manager, Role.Admin];
const writers = [Role.Manager, Role.Admin];

router.get(
  '/',
  requireAuth,
  requireActiveSubscription,
  requireRole(...readers),
  asyncHandler<AuthRequest>(getRosterRange),
);

router.post(
  '/shifts',
  requireAuth,
  requireActiveSubscription,
  requireRole(...writers),
  asyncHandler<AuthRequest>(createRosterShift),
);

export default router;
