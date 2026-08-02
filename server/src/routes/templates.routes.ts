import { Router } from 'express';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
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
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getTemplateFromStatus,
);
router.post(
  '/make-shift',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  postShiftTemplate,
);
router.post(
  '/make-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  postRosterTemplate,
);
router.post(
  '/make-template',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  postTemplate,
);
router.get(
  '/get-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getRoster,
);
router.get(
  '/get-shift',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getShift,
);
router.get(
  '/get-template',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  getTemplate,
);
router.patch(
  '/patch-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  patchRoster,
);
router.patch(
  '/patch-shift',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  patchShift,
);
router.patch(
  '/publish-draft',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  publishDraft,
);
router.patch(
  '/archive',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  archiveTemplate,
);
router.delete(
  '/delete-shifts',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteShift,
);
router.delete(
  '/delete-roster',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteRoster,
);
router.delete(
  '/delete-template',
  requireApiAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  deleteTemplate,
);

export default router;
