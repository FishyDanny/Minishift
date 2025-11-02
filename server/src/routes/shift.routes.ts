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
} from '../controllers/shift.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/my-shifts', requireAuth, getMyShifts);
router.get('/department', requireAuth, getDepartmentShifts);
router.get('/search', requireAuth, getShiftsByEmployeeName);
router.get('/employee/:employee_id', requireAuth, getShiftsByEmployee);
router.get('/shift-id/:shift_id', requireAuth, getShiftById);
router.post('/create', requireAuth, createShift);
router.patch('/assignShift', requireAuth, assignShift);
router.post('/post-shift', requireAuth, postShift);
router.get('/my-posted-shifts', requireAuth, getPostedShifts);
router.get('/available-shifts', requireAuth, getAvailableShifts);
router.post('/offer-trade', requireAuth, createTradeOffer);
router.get('/trade-requests', requireAuth, getTradeRequestsByCompany);
router.delete('/cancel-post', requireAuth, cancelPostShift);
router.post('/owner-respond-offer', requireAuth, ownerRespondToOffer);
router.post('/manager-action', requireAuth, managerRespondToTrade);
router.get('/my-outgoing-trades', requireAuth, getMyOutgoingTrades);

export default router;
