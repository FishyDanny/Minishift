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
import { authRateLimiter } from '../middleware/security.middleware';
import { Role } from '../../../shared/types/user.types';
import { asyncHandler } from '../middleware/error.middleware';
import {
  forgotPassword,
  resetPassword,
} from '../controllers/password-reset.controller';
import { sendInviteEmail } from '../controllers/invite-email.controller';
import { requireStaffCapacity } from '../middleware/staff-limit.middleware';

const router = express.Router();

// The unauthenticated surface: password guessing on one, free account
// creation on the other. This router is mounted at both /auth and /api/auth,
// and both mounts share one limiter instance, so the budget is per address
// rather than per path. The password-reset routes (#74) share it too.
// A code made under the plan's staff limit cannot be redeemed over it (#123).
router.post(
  '/register',
  authRateLimiter,
  requireStaffCapacity('invite-code'),
  register,
);
router.post('/login', authRateLimiter, login);
router.post('/forgot-password', authRateLimiter, asyncHandler(forgotPassword));
router.post('/reset-password', authRateLimiter, asyncHandler(resetPassword));
router.post('/logout', logout);
router.post(
  '/generate-code',
  requireApiAuth,
  requireRole(Role.Admin),
  requireStaffCapacity('session'),
  generateInviteCode,
);
// Make a code and email it with a sign-up link (#73). Log-only until an
// email provider is configured, so the code is returned as well.
router.post(
  '/invite-email',
  requireApiAuth,
  requireRole(Role.Admin),
  requireStaffCapacity('session'),
  asyncHandler(sendInviteEmail),
);
router.get('/profile/:userId?', requireApiAuth, getProfile);
router.post('/profile', requireApiAuth, getProfile);
router.get('/getAssignableUsers', requireApiAuth, getAssignableUsers);

export default router;
