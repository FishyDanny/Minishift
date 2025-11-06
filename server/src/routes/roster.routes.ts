import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types/user.types';
import express from 'express';
import {
  getMyRoster,
  createNewRoster,
  updateRoster,
} from '../controllers/roster.controller';

const router = express.Router();

router.get(
  '/my-roster',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  getMyRoster,
);
router.post(
  '/my-roster',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  createNewRoster,
);
router.patch(
  '/my-roster',
  requireAuth,
  requireRole(Role.Manager, Role.Admin),
  updateRoster,
);

export default router;
