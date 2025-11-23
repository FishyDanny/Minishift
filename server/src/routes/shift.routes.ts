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
  cancelShift,
  deleteShiftFromRoster,
} from '../controllers/shift.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types/user.types';

const router = Router();

router.get('/my-shifts', requireAuth, getMyShifts);
router.get(
  '/department',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  getDepartmentShifts,
);
router.get(
  '/search',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  getShiftsByEmployeeName,
);
router.get(
  '/employee/:employee_id',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  getShiftsByEmployee,
);
router.get('/shift-id/:shift_id', requireAuth, getShiftById);
router.post('/post-shift', requireAuth, postShift);
router.get('/my-posted-shifts', requireAuth, getPostedShifts);
router.get('/available-shifts', requireAuth, getAvailableShifts);
router.post('/offer-trade', requireAuth, createTradeOffer);
router.get(
  '/trade-requests',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  getTradeRequestsByCompany,
);
router.delete('/cancel-post', requireAuth, cancelPostShift);
router.delete(
  '/delete-shift',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  deleteShiftFromRoster,
);
router.post('/owner-respond-offer', requireAuth, ownerRespondToOffer);
router.post(
  '/manager-action',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  managerRespondToTrade,
);
router.get('/my-outgoing-trades', requireAuth, getMyOutgoingTrades);
router.delete('/cancel-trade-offer', requireAuth, cancelTradeOffer);
router.get('/unassigned', requireAuth, getUnassignedShiftsForMonth);
router.patch(
  '/bulk-assign',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  bulkAssignShifts,
);
router.post(
  '/create',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  createShift,
);

router.post(
  '/createShiftNoRoster',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  createShiftNoRoster,
);

router.patch(
  '/patchRosterToShifts',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  patchRosterToShifts,
);

router.patch(
  '/assignShift',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  assignShift,
);

router.patch(
  '/update',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  updateShift,
);

router.delete(
  '/cancel',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  cancelShift,
);

export default router;
