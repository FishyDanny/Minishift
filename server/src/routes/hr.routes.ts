import express, { Router } from 'express';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { requirePlan } from '../middleware/plan.middleware';
import { Role } from '../../../shared/types/user.types';
import { Plan } from '../../../shared/types/billing.types';
// requirePlan takes Plan values; Plan is a string-literal union, so pass the
// literals directly.
import { asyncHandler } from '../middleware/error.middleware';
import { AuthRequest } from '../types/auth-request';
import {
  acknowledgePolicy,
  createPolicy,
  deletePolicyDraft,
  employeeAcknowledgements,
  getPolicy,
  listPolicies,
  listPolicyVersions,
  pendingPolicies,
  policyAcknowledgements,
  publishPolicy,
  updatePolicyDraft,
  withdrawPolicy,
} from '../controllers/policy.controller';
import {
  deleteDocument,
  downloadDocument,
  uploadDocument,
} from '../controllers/document.controller';
import { DOCUMENT_MAX_BYTES } from '../../../shared/types/hr.types';
import {
  getOnboarding,
  completeOnboardingTask,
  createOffboarding,
  completeOffboardingTask,
  createScreening,
  getScreenings,
  getProfile,
  updateProfileExtension,
  listViolations,
} from '../controllers/hr.controller';

const router = Router();

// All HR routes: authed + active subscription + Pro/Premium plan.
const hrGate = [
  requireApiAuth,
  requireActiveSubscription,
  requirePlan('pro', 'premium' as Plan),
];

// Policies (#110, #112, #113, #115, #116). Everyone in the company can read
// the library and the versions in force; drafts, tracking and exports are for
// managers; writing is for the owner. /pending is registered before /:id.
const admin = requireRole(Role.Admin);
const managers = requireRole(Role.Manager, Role.Admin);
const h = asyncHandler<AuthRequest>;

router.get('/policies', ...hrGate, h(listPolicies));
router.get('/policies/pending', ...hrGate, h(pendingPolicies));
router.get(
  '/policies/by-employee/:profileId',
  ...hrGate,
  h(employeeAcknowledgements),
);
router.post('/policies', ...hrGate, admin, h(createPolicy));
router.get('/policies/:id', ...hrGate, h(getPolicy));
router.patch('/policies/:id', ...hrGate, admin, h(updatePolicyDraft));
router.delete('/policies/:id', ...hrGate, admin, h(deletePolicyDraft));
router.get('/policies/:id/versions', ...hrGate, h(listPolicyVersions));
router.get(
  '/policies/:id/acknowledgements',
  ...hrGate,
  managers,
  h(policyAcknowledgements),
);
router.post('/policies/:id/publish', ...hrGate, admin, h(publishPolicy));
router.post('/policies/:id/withdraw', ...hrGate, admin, h(withdrawPolicy));
router.post('/policies/:id/acknowledge', ...hrGate, h(acknowledgePolicy));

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
// Documents (#86): the request body is the file. Self or manager/admin;
// the company always comes from the session.
router.post(
  '/profiles/:id/documents',
  ...hrGate,
  express.raw({ type: () => true, limit: DOCUMENT_MAX_BYTES + 1024 }),
  h(uploadDocument),
);
router.get('/documents/:documentId', ...hrGate, h(downloadDocument));
router.delete('/documents/:documentId', ...hrGate, h(deleteDocument));

// Violations (manager/admin)
router.get(
  '/violations',
  ...hrGate,
  requireRole(Role.Manager, Role.Admin),
  listViolations,
);

export default router;
