import express from 'express';
import { changeUserRole, getEmployees } from '../controllers/users.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types/user.types';

const router = express.Router();

router.patch(
  '/:id/change-role',
  requireApiAuth,
  requireRole(Role.Admin),
  changeUserRole,
);
router.get(
  '/get-employees',
  requireApiAuth,
  requireRole(Role.Admin, Role.Manager),
  getEmployees,
);

export default router;
