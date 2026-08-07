import { Router } from 'express';
import {
  getSettings,
  updateSettings,
} from '../controllers/settings.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { AuthRequest } from '../types/auth-request';
import { Role } from '../../../shared/types/user.types';

const router = Router();

// Anyone signed in can read the limits — staff see them on the scheduler and
// violation screens. Only an admin can change them.
//
// asyncHandler is what routes a rejected promise to the central error handler.
// Without it Express 4 leaves the request hanging. This router is the worked
// example for #80; the rest still use their own try/catch.
router.get('/', requireApiAuth, asyncHandler<AuthRequest>(getSettings));
router.put(
  '/',
  requireApiAuth,
  requireRole(Role.Admin),
  asyncHandler<AuthRequest>(updateSettings),
);

export default router;
