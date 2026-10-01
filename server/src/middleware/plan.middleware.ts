import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types/auth-request';
import { Plan } from '../../../shared/types/billing.types';
import { EARLY_ACCESS } from '../../../shared/types/plans';
import {
  isBillingEnabled,
  getCompanySubscription,
} from '../services/stripe.service';

/**
 * Feature-scope gate. Mounts AFTER requireAuth + requireActiveSubscription.
 * Returns 402 when the company's plan is not in the allowed set — used to
 * restrict the HR module (M3) to Pro/Premium and the Monitor module (M4)
 * to Premium. Like requireActiveSubscription, it short-circuits (passes)
 * when billing is not configured, so dev/test are unaffected.
 *
 * A grandfathered company (plan NULL) is treated as NOT having the feature:
 * HR/Monitor are paid Pro/Premium capabilities, so a pre-billing company
 * must choose a qualifying plan to unlock them.
 *
 * During free early access every feature is included, so a gate Pro would
 * clear lets everyone through. Premium-only gates (Monitor) stay: that module
 * is held back for legal sign-off, not for payment.
 */
export function requirePlan(...allowed: Plan[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!isBillingEnabled()) {
      return next();
    }
    if (EARLY_ACCESS && allowed.includes('pro')) {
      return next();
    }
    try {
      if (!req.user?.company_id) {
        return res
          .status(401)
          .json({ error: 'Unauthorized: no company context' });
      }
      const info = await getCompanySubscription(req.user.company_id);
      if (allowed.includes(info.plan)) {
        return next();
      }
      // The pricing page sells the 14-day trial as a Pro trial, so a trialing
      // company clears any gate Pro itself would clear — otherwise people
      // evaluate a product they cannot actually see. It stops there: Monitor
      // is a Premium-only add-on billed separately, and a trial that handed it
      // out free would be giving away a paid module.
      if (info.status === 'trialing' && allowed.includes('pro')) {
        return next();
      }
      return res.status(402).json({
        error: 'Plan upgrade required',
        plan: info.plan,
        required: allowed.filter((p) => p !== null),
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Plan check failed';
      console.error('Plan gate error:', message);
      return res.status(500).json({ error: 'Failed to verify plan' });
    }
  };
}
