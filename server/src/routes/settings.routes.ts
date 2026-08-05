import { Router } from 'express';
import {
  getSettings,
  updateSettings,
} from '../controllers/settings.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types/user.types';

const router = Router();

// Anyone signed in can read the limits — staff see them on the scheduler and
// violation screens. Only an admin can change them.
router.get('/', requireApiAuth, getSettings);
router.put('/', requireApiAuth, requireRole(Role.Admin), updateSettings);

export default router;
