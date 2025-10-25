import express from 'express';
import { changeUserRole, getEmployees } from '../controllers/users.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';

const router = express.Router();

router.patch('/:id/change-role', requireAuth, requireRole('admin'), changeUserRole);
router.get('/get-employees', requireAuth, requireRole('admin', 'manager'), getEmployees);

export default router;
