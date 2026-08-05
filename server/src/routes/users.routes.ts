import express from 'express';
import { getEmployees, changeUserRole } from '../controllers/users.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types';

const router = express.Router();

router.get('/staff', requireApiAuth, requireRole(Role.Admin), getEmployees);
router.put(
  '/staff/role',
  requireApiAuth,
  requireRole(Role.Admin),
  changeUserRole,
);

export default router;
