import type { NextFunction, Request, Response } from 'express';
import type { AuthRequest } from '../types/auth-request';
import {
  LIMITS_ENFORCED,
  PLANS,
  paymentLimitsActive,
  planLimitNotice,
  staffUsage,
  workspaceTier,
} from '../../../shared/types/plans';
import { isBillingEnabled } from '../services/stripe.service';
import { isEarlyAccess } from '../utils/early-access';
import {
  companyForInviteCode,
  countStaff,
  getCompanyPlan,
} from '../data-access/staff-limit.repository';

/**
 * The server side of the plan staff limit (#123).
 *
 * The invite dialog already works out whether another invite would pass the
 * limit, but a limit that lives only in the browser is a suggestion: anyone
 * can call the API. This applies the same rule, with the same shared
 * functions, at the two places a person can be added:
 *   - making an invite code (the owner is at the limit already), and
 *   - registering with a code (a code made under the limit, redeemed after
 *     the workspace filled up).
 *
 * During free early access, while limits are not enforced, or while payments
 * are off, it lets everything through: nobody is paying, so nobody is
 * capped. All three switches are injectable so tests can turn enforcement on.
 */
export interface StaffLimitOptions {
  enforced?: () => boolean;
  billingOn?: () => boolean;
  earlyAccess?: () => boolean;
}

/** Where the company comes from: the session, or the invite code in the body. */
export type CompanySource = 'session' | 'invite-code';

export function requireStaffCapacity(
  source: CompanySource,
  options: StaffLimitOptions = {},
) {
  const enforced = options.enforced ?? (() => LIMITS_ENFORCED);
  const billingOn = options.billingOn ?? isBillingEnabled;
  const earlyAccess = options.earlyAccess ?? (() => isEarlyAccess());

  return async (req: Request, res: Response, next: NextFunction) => {
    if (!paymentLimitsActive(billingOn(), enforced(), earlyAccess())) {
      return next();
    }
    try {
      let companyId: string | null = null;
      if (source === 'session') {
        companyId = (req as AuthRequest).user?.company_id ?? null;
      } else {
        const code = req.body?.inviteCode;
        // No code means a new company is being created; nothing to cap.
        if (typeof code !== 'string' || code.trim() === '') return next();
        companyId = await companyForInviteCode(code.trim());
        // An unknown or used code is register's own error to report.
        if (!companyId) return next();
      }
      if (!companyId) return next();

      const [used, plan] = await Promise.all([
        countStaff(companyId),
        getCompanyPlan(companyId),
      ]);
      const tier = workspaceTier(plan, true);
      const usage = staffUsage(used, tier);
      if (!usage.atLimit) return next();

      const notice = planLimitNotice(used, tier, true, true, false);
      return res.status(402).json({
        success: false,
        error:
          source === 'session'
            ? `${notice.title}. ${notice.body}`
            : `This workspace is full: its ${PLANS[tier].name} plan covers ${usage.limit} staff. Ask the owner to upgrade, then use the code again.`,
        code: 'STAFF_LIMIT_REACHED',
        limit: usage.limit,
        used: usage.used,
        upgradeTo: usage.upgradeTo,
      });
    } catch (err) {
      return next(err);
    }
  };
}
