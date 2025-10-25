import { Router } from 'express';
import {
  getMyShifts,
  getShiftsByEmployee,
  getShiftById,
  createShift,
  getDepartmentShifts,
  getShiftsByEmployeeName,
  assignShift,
} from '../controllers/shift.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';

const router = Router();

router.get('/my-shifts', requireAuth, getMyShifts);
router.get('/department', requireAuth, requireRole('manager', 'admin'), getDepartmentShifts);
router.get('/search', requireAuth, requireRole('manager', 'admin'), getShiftsByEmployeeName);
router.get('/employee/:employee_id', requireAuth, requireRole('manager', 'admin'), getShiftsByEmployee);
router.get('/shift-id/:shift_id', requireAuth, getShiftById);
router.post('/create', requireAuth, requireRole('manager', 'admin'), createShift);
router.patch('/assignShift', requireAuth, requireRole('manager', 'admin'), assignShift);

export default router;
