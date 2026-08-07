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
import { badRequest, forbidden } from '../utils/errors';

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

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

/**
 * Converted to the #80 pattern as the worked example: no try/catch, throw an
 * AppError for the cases we chose, and let anything unforeseen reach the
 * central handler with a request id attached. The response shapes below are
 * unchanged -- the client still reads `{ success, data }`.
 */
export async function getSettings(req: AuthRequest, res: Response) {
  const companyId = req.user?.company_id;
  if (!companyId) throw badRequest('No company on this account');
  return ok(res, await getCompanySettings(companyId));
}

export async function updateSettings(req: AuthRequest, res: Response) {
  if (req.user?.role !== Role.Admin) {
    throw forbidden('Only an admin can change these');
  }
  const companyId = req.user?.company_id;
  if (!companyId) throw badRequest('No company on this account');

  const { maxDailyHours, maxMonthlyHours, minRestHours, timezone } =
    (req.body ?? {}) as Partial<ComplianceLimits> & { timezone?: string };

  const zone = timezone ?? DEFAULT_TIMEZONE;
  if (!(SUPPORTED_TIMEZONES as readonly string[]).includes(zone)) {
    throw badRequest(`Unsupported timezone: ${zone}`);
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

  if (errors.length) throw badRequest(errors.join('. '));

  // A rest period at or above the daily cap can never be satisfied by two
  // shifts in a day, which would silently make most rosters infeasible.
  if ((minRestHours as number) + (maxDailyHours as number) > 24) {
    throw badRequest(
      'Daily maximum plus rest period cannot exceed 24 hours — no roster could satisfy both.',
    );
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
}
