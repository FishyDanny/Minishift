import { Router } from 'express';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { requirePlan } from '../middleware/plan.middleware';
import { requireAgentToken } from '../middleware/agent-auth.middleware';
import { Role } from '../../../shared/types/user.types';
import { Plan } from '../../../shared/types/billing.types';
import { requireAuth } from '../middleware/auth.middleware';
import {
  // agent
  agentConsent,
  agentActiveShift,
  agentRotateToken,
  agentIngestEvents,
  agentIngestScreenshot,
  agentIngestFlag,
  // manager / dashboard
  getDashboard,
  getActivity,
  getProductivity,
  getConsentRoster,
  updateRetention,
  listBlocklist,
  createBlocklist,
  updateBlocklistEntry,
  deleteBlocklistEntry,
  // self
  getSelf,
  revokeSelfConsent,
  exportSelf,
  deleteSelf,
} from '../controllers/monitor.controller';

const router = Router();

// --- Manager / dashboard: session + Premium plan -------------------------
const dashGate = [
  requireApiAuth,
  requireActiveSubscription,
  requirePlan('premium' as Plan),
];

router.get(
  '/dashboard',
  ...dashGate,
  requireRole(Role.Manager, Role.Admin),
  getDashboard,
);
router.get(
  '/activity/:profileId',
  ...dashGate,
  requireRole(Role.Manager, Role.Admin),
  getActivity,
);
router.get(
  '/productivity',
  ...dashGate,
  requireRole(Role.Manager, Role.Admin),
  getProductivity,
);
router.get(
  '/consent-roster',
  ...dashGate,
  requireRole(Role.Manager, Role.Admin),
  getConsentRoster,
);
router.patch(
  '/retention',
  ...dashGate,
  requireRole(Role.Admin),
  updateRetention,
);

router.get(
  '/blocklist',
  ...dashGate,
  requireRole(Role.Manager, Role.Admin),
  listBlocklist,
);
router.post(
  '/blocklist',
  ...dashGate,
  requireRole(Role.Admin),
  createBlocklist,
);
router.patch(
  '/blocklist/:id',
  ...dashGate,
  requireRole(Role.Admin),
  updateBlocklistEntry,
);
router.delete(
  '/blocklist/:id',
  ...dashGate,
  requireRole(Role.Admin),
  deleteBlocklistEntry,
);

// --- Employee self (session; transparency + right of erasure) ------------
router.get('/self', requireApiAuth, requireActiveSubscription, getSelf);
router.post(
  '/consent/revoke',
  requireApiAuth,
  requireActiveSubscription,
  revokeSelfConsent,
);
router.get('/export', requireApiAuth, requireActiveSubscription, exportSelf);
router.post('/delete', requireApiAuth, requireActiveSubscription, deleteSelf);

// --- Consent bootstrap: the employee's own session ----------------------
// Consent is something a person gives for themselves, so it needs that
// person's session (cookie or Bearer JWT, the agent signs in with the
// employee's credentials per docs/AGENT.md). An API key is deliberately not
// accepted: a key belongs to the company, and a company must not be able to
// record consent on an employee's behalf. The controller takes the profile and
// company from the session, never from the body. The plan gate applies too;
// like every plan gate it passes while billing is off, which is why the auth
// here cannot depend on billing.
router.post(
  '/consent',
  requireAuth,
  requireActiveSubscription,
  requirePlan('premium' as Plan),
  agentConsent,
);

// --- Agent routes: agent-token only, no session --------------------------
router.get('/active-shift', requireAgentToken, agentActiveShift);
router.post('/agent/token', requireAgentToken, agentRotateToken);
router.post('/ingest/events', requireAgentToken, agentIngestEvents);
router.post('/ingest/screenshot', requireAgentToken, agentIngestScreenshot);
router.post('/ingest/flag', requireAgentToken, agentIngestFlag);

export default router;
