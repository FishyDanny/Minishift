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
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { Role } from '../../../shared/types/user.types';

const router = Router();

router.get(
  '/my-shifts',
  requireApiAuth,
  requireActiveSubscription,
  getMyShifts,
);
router.get(
  '/department',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getDepartmentShifts,
);
router.get(
  '/search',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getShiftsByEmployeeName,
);
router.get(
  '/employee/:employee_id',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getShiftsByEmployee,
);
router.get(
  '/shift-id/:shift_id',
  requireApiAuth,
  requireActiveSubscription,
  getShiftById,
);
router.post(
  '/post-shift',
  requireApiAuth,
  requireActiveSubscription,
  postShift,
);
router.get(
  '/my-posted-shifts',
  requireApiAuth,
  requireActiveSubscription,
  getPostedShifts,
);
router.get(
  '/available-shifts',
  requireApiAuth,
  requireActiveSubscription,
  getAvailableShifts,
);
router.post(
  '/offer-trade',
  requireApiAuth,
  requireActiveSubscription,
  createTradeOffer,
);
router.get(
  '/trade-requests',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getTradeRequestsByCompany,
);
router.delete(
  '/cancel-post',
  requireApiAuth,
  requireActiveSubscription,
  cancelPostShift,
);
router.post(
  '/owner-respond-offer',
  requireApiAuth,
  requireActiveSubscription,
  ownerRespondToOffer,
);
router.post(
  '/manager-action',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  managerRespondToTrade,
);
router.get(
  '/my-outgoing-trades',
  requireApiAuth,
  requireActiveSubscription,
  getMyOutgoingTrades,
);
router.delete(
  '/cancel-trade-offer',
  requireApiAuth,
  requireActiveSubscription,
  cancelTradeOffer,
);
router.get(
  '/unassigned',
  requireApiAuth,
  requireActiveSubscription,
  getUnassignedShiftsForMonth,
);
router.patch(
  '/bulk-assign',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  bulkAssignShifts,
);
router.post(
  '/create',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  createShift,
);

router.post(
  '/createShiftNoRoster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  createShiftNoRoster,
);

router.patch(
  '/patchRosterToShifts',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  patchRosterToShifts,
);

router.patch(
  '/assignShift',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  assignShift,
);

router.patch(
  '/update',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  updateShift,
);

// Consolidated delete endpoint - supports both query params and body
router.delete(
  '/delete',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteShift,
);

export default router;
