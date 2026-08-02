import { Router } from 'express';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { requirePlan } from '../middleware/plan.middleware';
import { requireAgentToken } from '../middleware/agent-auth.middleware';
import { Role } from '../../../shared/types/user.types';
import { Plan } from '../../../shared/types/billing.types';
import {
  isBillingEnabled,
  getCompanySubscription,
} from '../services/stripe.service';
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

// --- Agent routes: agent-token only, no session --------------------------
// Consent bootstrap additionally requires the company to be on Premium —
// enforced inline (the agent has no session to carry the plan gate).
router.post('/consent', requireAgentTokenBootstrap, agentConsent);
router.get('/active-shift', requireAgentToken, agentActiveShift);
router.post('/agent/token', requireAgentToken, agentRotateToken);
router.post('/ingest/events', requireAgentToken, agentIngestEvents);
router.post('/ingest/screenshot', requireAgentToken, agentIngestScreenshot);
router.post('/ingest/flag', requireAgentToken, agentIngestFlag);

export default router;

/**
 * Bootstrap guard for /monitor/consent: the agent has no token yet (it's
 * requesting one), so it can't go through requireAgentToken. Instead it must
 * prove the company is Premium before a consent row can be created. We accept
 * company_id in the body and check the plan. When billing is not configured
 * (dev/test) everyone passes.
 */
function requireAgentTokenBootstrap(
  req: import('express').Request,
  res: import('express').Response,
  next: import('express').NextFunction,
) {
  const companyId: string | undefined = req.body?.company_id;
  if (!isBillingEnabled()) return next();
  if (!companyId)
    return res.status(400).json({ error: 'company_id is required' });
  getCompanySubscription(companyId)
    .then((info) => {
      if (info.plan === 'premium') return next();
      return res
        .status(402)
        .json({ error: 'Premium plan required for Monitor', plan: info.plan });
    })
    .catch(() => res.status(500).json({ error: 'Failed to verify plan' }));
}
