import { Router } from 'express';
import { autogenerateSchedule } from '../controllers/schedule.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { Role } from '../../../shared/types/user.types';

const router = Router();

router.post(
  '/generate-schedule',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  autogenerateSchedule,
);

export default router;
