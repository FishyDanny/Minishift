import { Router } from 'express';
import {
  getMyShifts,
  getShiftsByEmployee,
  getShiftById,
  createShift,
  getDepartmentShifts,
  getShiftsByEmployeeName,
  assignShift,
  postShift,
  getPostedShifts,
  getAvailableShifts,
  createTradeOffer,
  getTradeRequestsByCompany,
  cancelPostShift,
  ownerRespondToOffer,
  managerRespondToTrade,
  getMyOutgoingTrades,
  cancelTradeOffer,
  getUnassignedShiftsForMonth,
  bulkAssignShifts,
  createShiftNoRoster,
  patchRosterToShifts,
  updateShift,
  deleteShift,
} from '../controllers/shift.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { Role } from '../../../shared/types/user.types';

const router = Router();

router.get('/my-shifts', requireAuth, requireActiveSubscription, getMyShifts);
router.get(
  '/department',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getDepartmentShifts,
);
router.get(
  '/search',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getShiftsByEmployeeName,
);
router.get(
  '/employee/:employee_id',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getShiftsByEmployee,
);
router.get(
  '/shift-id/:shift_id',
  requireAuth,
  requireActiveSubscription,
  getShiftById,
);
router.post('/post-shift', requireAuth, requireActiveSubscription, postShift);
router.get(
  '/my-posted-shifts',
  requireAuth,
  requireActiveSubscription,
  getPostedShifts,
);
router.get(
  '/available-shifts',
  requireAuth,
  requireActiveSubscription,
  getAvailableShifts,
);
router.post(
  '/offer-trade',
  requireAuth,
  requireActiveSubscription,
  createTradeOffer,
);
router.get(
  '/trade-requests',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getTradeRequestsByCompany,
);
router.delete(
  '/cancel-post',
  requireAuth,
  requireActiveSubscription,
  cancelPostShift,
);
router.post(
  '/owner-respond-offer',
  requireAuth,
  requireActiveSubscription,
  ownerRespondToOffer,
);
router.post(
  '/manager-action',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  managerRespondToTrade,
);
router.get(
  '/my-outgoing-trades',
  requireAuth,
  requireActiveSubscription,
  getMyOutgoingTrades,
);
router.delete(
  '/cancel-trade-offer',
  requireAuth,
  requireActiveSubscription,
  cancelTradeOffer,
);
router.get(
  '/unassigned',
  requireAuth,
  requireActiveSubscription,
  getUnassignedShiftsForMonth,
);
router.patch(
  '/bulk-assign',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  bulkAssignShifts,
);
router.post(
  '/create',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  createShift,
);

router.post(
  '/createShiftNoRoster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  createShiftNoRoster,
);

router.patch(
  '/patchRosterToShifts',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  patchRosterToShifts,
);

router.patch(
  '/assignShift',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  assignShift,
);

router.patch(
  '/update',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  updateShift,
);

// Consolidated delete endpoint - supports both query params and body
router.delete(
  '/delete',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteShift,
);

export default router;
