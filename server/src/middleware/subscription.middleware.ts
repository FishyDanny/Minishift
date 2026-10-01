import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types/auth-request';
import {
  isBillingEnabled,
  getCompanySubscription,
} from '../services/stripe.service';
import { EARLY_ACCESS } from '../../../shared/types/plans';

/**
 * M1 subscription gate. Returns 402 Payment Required when the company's plan
 * is inactive (canceled / unpaid / incomplete), redirecting the client to
 * /billing. Trial and grandfathered (plan NULL) companies pass; when billing
 * is not configured (dev/test) everyone passes.
 *
 * Short-circuits with NO database query when billing is disabled, so local
 * dev and the test suite (which mocks the data layer, not pool.query) are
 * unaffected by the gate. Mount AFTER requireAuth so req.user is populated.
 *
 * Also passes everyone during free early access: there is nothing to pay, so
 * there is no subscription to require.
 */
export async function requireActiveSubscription(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  // Dev/test bypass: no Stripe configured → no gate, no DB hit.
  if (!isBillingEnabled() || EARLY_ACCESS) {
    return next();
  }

  try {
    const companyId = req.user?.company_id ?? req.apiKey?.companyId;
    if (!companyId) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: no company context' });
    }
    const info = await getCompanySubscription(companyId);
    if (info.active) {
      return next();
    }
    return res.status(402).json({
      error: 'Subscription required',
      plan: info.plan,
      status: info.status,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Subscription check failed';
    console.error('Subscription gate error:', message);
    return res.status(500).json({ error: 'Failed to verify subscription' });
  }
}
