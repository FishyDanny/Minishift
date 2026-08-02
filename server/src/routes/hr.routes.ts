import { Router } from 'express';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { requirePlan } from '../middleware/plan.middleware';
import { Role } from '../../../shared/types/user.types';
import { Plan } from '../../../shared/types/billing.types';
// requirePlan takes Plan values; Plan is a string-literal union, so pass the
// literals directly.
import {
  createPolicy,
  publishPolicy,
  listPolicies,
  pendingPolicies,
  acknowledgePolicy,
  getOnboarding,
  completeOnboardingTask,
  createOffboarding,
  completeOffboardingTask,
  createScreening,
  getScreenings,
  getProfile,
  updateProfileExtension,
  uploadDocument,
  listViolations,
} from '../controllers/hr.controller';

const router = Router();

// All HR routes: authed + active subscription + Pro/Premium plan.
const hrGate = [
  requireApiAuth,
  requireActiveSubscription,
  requirePlan('pro', 'premium' as Plan),
];

// Policies
router.post('/policies', ...hrGate, requireRole(Role.Admin), createPolicy);
router.post(
  '/policies/:id/publish',
  ...hrGate,
  requireRole(Role.Admin),
  publishPolicy,
);
router.get(
  '/policies',
  ...hrGate,
  requireRole(Role.Manager, Role.Admin),
  listPolicies,
);
router.get('/policies/pending', ...hrGate, pendingPolicies);
router.post('/policies/:id/acknowledge', ...hrGate, acknowledgePolicy);

// Onboarding (employee may read/complete their own; manager/admin anyone)
router.get('/onboarding/:profileId', ...hrGate, getOnboarding);
router.patch('/onboarding/:taskId', ...hrGate, completeOnboardingTask);

// Offboarding (manager/admin)
router.post(
  '/offboarding/:profileId',
  ...hrGate,
  requireRole(Role.Manager, Role.Admin),
  createOffboarding,
);
router.patch(
  '/offboarding/:taskId',
  ...hrGate,
  requireRole(Role.Manager, Role.Admin),
  completeOffboardingTask,
);

// Screenings (manager/admin)
router.post(
  '/screenings',
  ...hrGate,
  requireRole(Role.Manager, Role.Admin),
  createScreening,
);
router.get('/screenings/:profileId', ...hrGate, getScreenings);

// Enriched profiles + documents (self or manager/admin)
router.get('/profiles/:id', ...hrGate, getProfile);
router.patch('/profiles/:id/extension', ...hrGate, updateProfileExtension);
router.post('/profiles/:id/documents', ...hrGate, uploadDocument);

// Violations (manager/admin)
router.get(
  '/violations',
  ...hrGate,
  requireRole(Role.Manager, Role.Admin),
  listViolations,
);

export default router;
