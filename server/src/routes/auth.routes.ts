import express from 'express';
import {
  register,
  login,
  logout,
  generateInviteCode,
  getProfile,
  getAssignableUsers,
} from '../controllers/auth.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types/user.types';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.post(
  '/generate-code',
  requireApiAuth,
  requireRole(Role.Admin),
  generateInviteCode,
);
router.get('/profile/:userId?', requireApiAuth, getProfile);
router.post('/profile', requireApiAuth, getProfile);
router.get('/getAssignableUsers', requireApiAuth, getAssignableUsers);

export default router;
