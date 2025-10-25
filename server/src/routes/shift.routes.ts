import { Router } from 'express';
import {
  getMyShifts,
  getShiftsByEmployee,
  getShiftById,
  createShift,
  getDepartmentShifts,
  getShiftsByEmployeeName,
  assignShift,
  getUnassignedShiftsForMonth,
  bulkAssignShifts,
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
router.get('/unassigned', requireAuth, getUnassignedShiftsForMonth);
router.patch('/bulk-assign', requireAuth, bulkAssignShifts);

export default router;
