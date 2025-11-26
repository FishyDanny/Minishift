import express from 'express';
import { getEmployees, changeUserRole } from '../controllers/users.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types';

const router = express.Router();

router.get('/staff', requireAuth, requireRole(Role.Admin), getEmployees);
router.put('/staff/role', requireAuth, requireRole(Role.Admin), changeUserRole);

export default router;
