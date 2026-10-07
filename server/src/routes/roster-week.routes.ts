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
  getWhyUnfilled,
  getStaffNames,
  listPublishReceipts,
  getPublishReceipt,
  exportPublishReceipts,
  solveRange,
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

// Why each open shift in the range is still open: the signature feature.
router.get(
  '/why-unfilled',
  requireAuth,
  requireActiveSubscription,
  requireRole(...readers),
  asyncHandler<AuthRequest>(getWhyUnfilled),
);

// Names for labelling solver output on the Auto-Scheduler page.
router.get(
  '/staff',
  requireAuth,
  requireActiveSubscription,
  requireRole(...readers),
  asyncHandler<AuthRequest>(getStaffNames),
);

// Publish receipts: the saved record of each publish.
router.get(
  '/receipts',
  requireAuth,
  requireActiveSubscription,
  requireRole(...readers),
  asyncHandler<AuthRequest>(listPublishReceipts),
);
// Registered before /receipts/:id, which would otherwise take "export" as an
// id. Managers and the owner only: the file names staff and their hours.
router.get(
  '/receipts/export',
  requireAuth,
  requireActiveSubscription,
  requireRole(...writers),
  asyncHandler<AuthRequest>(exportPublishReceipts),
);
router.get(
  '/receipts/:id',
  requireAuth,
  requireActiveSubscription,
  requireRole(...readers),
  asyncHandler<AuthRequest>(getPublishReceipt),
);

router.post(
  '/shifts',
  requireAuth,
  requireActiveSubscription,
  requireRole(...writers),
  asyncHandler<AuthRequest>(createRosterShift),
);

// Fill a week's open shifts in one run, even across two months (#125).
// Managers and the owner, like the month solve on /scheduler.
router.post(
  '/solve',
  requireAuth,
  requireActiveSubscription,
  requireRole(...writers),
  asyncHandler<AuthRequest>(solveRange),
);

export default router;
