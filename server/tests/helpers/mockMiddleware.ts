import { Request, Response, NextFunction } from 'express';
import { mockData } from './mockDatabase';
import { Employee } from '../../../shared/types/user.types';

export const mockRequireAuth = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Get employee ID from test header
  const employeeId = req.headers['x-employee-id'] as string;

  if (!employeeId) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  // Look up user in mock database
  const user = mockData.profiles.get(employeeId);

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: Profile not found' });
  }

  req.user = user as Employee;
  next();
};

export const mockRequireRole = (...allowed: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role as string | undefined;
    if (!role || !allowed.includes(role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};

/**
 * Mock subscription gate (#9). Mirrors the real middleware's decision but reads
 * from mockData instead of the database. Default seeded company is Pro/active
 * so existing tests pass; override via createTestCompany to test the 402 path.
 */
export const mockRequireActiveSubscription = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = (req as unknown as Record<string, unknown>).user as
    | Employee
    | undefined;
  const companyId = user?.company_id;

  if (!companyId) {
    return res
      .status(402)
      .json({ error: 'Subscription required', redirect: '/billing' });
  }

  const company = mockData.companies.get(companyId);
  if (!company) {
    return res
      .status(402)
      .json({ error: 'Subscription required', redirect: '/billing' });
  }

  const now = Date.now();
  const trialEnd = company.trial_ends_at
    ? new Date(company.trial_ends_at).getTime()
    : NaN;
  const trialActive =
    company.plan === 'trial' && !Number.isNaN(trialEnd) && trialEnd > now;
  const paidActive =
    company.plan !== null &&
    company.plan !== 'canceled' &&
    company.plan !== 'trial' &&
    company.subscription_status === 'active';
  const grandfathered = company.plan === null;

  if (trialActive || paidActive || grandfathered) {
    return next();
  }

  return res.status(402).json({
    error: 'Subscription required',
    plan: company.plan,
    status: company.subscription_status,
  });
};
