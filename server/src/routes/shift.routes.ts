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
router.post(
  '/create',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  createShift,
);
router.patch(
  '/assignShift',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  assignShift,
);

export default router;
