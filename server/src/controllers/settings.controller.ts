import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { Role } from '../../../shared/types/user.types';
import {
  getCompanySettings,
  saveComplianceLimits,
} from '../data-access/settings.repository';
import {
  COMPLIANCE_LIMIT_BOUNDS,
  DEFAULT_TIMEZONE,
  SUPPORTED_TIMEZONES,
  type ComplianceLimits,
} from '../../../shared/types/settings.types';

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

const fail = (res: Response, error: unknown, status = 400) => {
  const message =
    error instanceof Error ? error.message : 'An unexpected error occurred';
  res.status(status).json({ success: false, error: message });
};

/**
 * Validate one threshold, returning an error string or null. Rejecting these
 * at the API matters as much as in the form: these numbers become hard
 * constraints in the solver, and a nonsensical value would either make every
 * roster infeasible or quietly allow a breach.
 */
const checkBound = (
  label: string,
  value: unknown,
  bounds: { min: number; max: number },
): string | null => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return `${label} must be a number`;
  }
  if (value < bounds.min || value > bounds.max) {
    return `${label} must be between ${bounds.min} and ${bounds.max}`;
  }
  return null;
};

export async function getSettings(req: AuthRequest, res: Response) {
  try {
    const companyId = req.user?.company_id;
    if (!companyId) return fail(res, new Error('No company on this account'));
    return ok(res, await getCompanySettings(companyId));
  } catch (err: unknown) {
    return fail(res, err, 500);
  }
}

export async function updateSettings(req: AuthRequest, res: Response) {
  try {
    if (req.user?.role !== Role.Admin) {
      return res
        .status(403)
        .json({ success: false, error: 'Only an admin can change these' });
    }
    const companyId = req.user?.company_id;
    if (!companyId) return fail(res, new Error('No company on this account'));

    const { maxDailyHours, maxMonthlyHours, minRestHours, timezone } =
      (req.body ?? {}) as Partial<ComplianceLimits> & { timezone?: string };

    const zone = timezone ?? DEFAULT_TIMEZONE;
    if (!(SUPPORTED_TIMEZONES as readonly string[]).includes(zone)) {
      return res
        .status(400)
        .json({ success: false, error: `Unsupported timezone: ${zone}` });
    }

    const errors = [
      checkBound(
        'Daily maximum',
        maxDailyHours,
        COMPLIANCE_LIMIT_BOUNDS.maxDailyHours,
      ),
      checkBound(
        'Monthly cap',
        maxMonthlyHours,
        COMPLIANCE_LIMIT_BOUNDS.maxMonthlyHours,
      ),
      checkBound(
        'Rest period',
        minRestHours,
        COMPLIANCE_LIMIT_BOUNDS.minRestHours,
      ),
    ].filter((e): e is string => e !== null);

    if (errors.length) {
      return res.status(400).json({ success: false, error: errors.join('. ') });
    }

    // A rest period at or above the daily cap can never be satisfied by two
    // shifts in a day, which would silently make most rosters infeasible.
    if ((minRestHours as number) + (maxDailyHours as number) > 24) {
      return res.status(400).json({
        success: false,
        error:
          'Daily maximum plus rest period cannot exceed 24 hours — no roster could satisfy both.',
      });
    }

    const saved = await saveComplianceLimits(
      companyId,
      {
        maxDailyHours: maxDailyHours as number,
        maxMonthlyHours: maxMonthlyHours as number,
        minRestHours: minRestHours as number,
      },
      zone,
    );
    return ok(res, saved);
  } catch (err: unknown) {
    return fail(res, err, 500);
  }
}
