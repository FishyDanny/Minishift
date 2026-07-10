import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { Role } from '../../../shared/types/user.types';
import {
  getTemplateFromStatus,
  postShiftTemplate,
  postRosterTemplate,
  postTemplate,
  getRoster,
  getShift,
  patchRoster,
  patchShift,
  publishDraft,
  getTemplate,
  archiveTemplate,
  deleteShift,
  deleteRoster,
  deleteTemplate,
} from '../controllers/template.controller';

const router = Router();

router.get(
  '/get-from-status',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getTemplateFromStatus,
);
router.post(
  '/make-shift',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  postShiftTemplate,
);
router.post(
  '/make-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  postRosterTemplate,
);
router.post(
  '/make-template',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  postTemplate,
);
router.get(
  '/get-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getRoster,
);
router.get(
  '/get-shift',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getShift,
);
router.get(
  '/get-template',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getTemplate,
);
router.patch(
  '/patch-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  patchRoster,
);
router.patch(
  '/patch-shift',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  patchShift,
);
router.patch(
  '/publish-draft',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  publishDraft,
);
router.patch(
  '/archive',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  archiveTemplate,
);
router.delete(
  '/delete-shifts',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteShift,
);
router.delete(
  '/delete-roster',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteRoster,
);
router.delete(
  '/delete-template',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteTemplate,
);

export default router;
