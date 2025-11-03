import express from 'express';
import {
  register,
  login,
  generateInviteCode,
  getProfile,
  getAssignableUsers,
} from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types/user.types';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post(
  '/generate-code',
  requireAuth,
  requireRole(Role.Admin),
  generateInviteCode,
);
router.get('/profile/:userId?', requireAuth, getProfile); 
router.post('/profile', requireAuth, getProfile);
router.get('/getAssignableUsers', requireAuth, getAssignableUsers);

export default router;
