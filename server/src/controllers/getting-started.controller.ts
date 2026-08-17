import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { Role } from '../../../shared/types/user.types';
import { GettingStartedService } from '../services/getting-started.service';
import { badRequest, forbidden } from '../utils/errors';

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

const companyOf = (req: AuthRequest): string => {
  const companyId = req.user?.company_id;
  if (!companyId) throw badRequest('No company on this account');
  return companyId;
};

/**
 * Anyone signed in may read their company's progress — the checklist is only
 * rendered for an owner, but a 403 on a dashboard load would be noise in the
 * logs for every employee.
 */
export async function getStatus(req: AuthRequest, res: Response) {
  return ok(res, await GettingStartedService.status(companyOf(req)));
}

/**
 * Writing sample staff and shifts into a company is an admin action. A
 * manager can build rosters, but populating the venue with six fictional
 * employees changes what everyone else sees.
 */
export async function loadSample(req: AuthRequest, res: Response) {
  if (req.user?.role !== Role.Admin) {
    throw forbidden('Only an admin can load sample data');
  }
  const userId = req.user?.id;
  if (!userId) throw badRequest('No user on this request');

  return ok(
    res,
    await GettingStartedService.loadSample(companyOf(req), userId),
    201,
  );
}

export async function clearSample(req: AuthRequest, res: Response) {
  if (req.user?.role !== Role.Admin) {
    throw forbidden('Only an admin can clear sample data');
  }
  return ok(res, await GettingStartedService.clear(companyOf(req)));
}
