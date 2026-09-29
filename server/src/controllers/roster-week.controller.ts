import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { RosterWeekService, parseRange } from '../services/roster-week.service';
import { badRequest } from '../utils/errors';

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

/** Company and user always come from the session, never the request body. */
const sessionOf = (req: AuthRequest): { companyId: string; userId: string } => {
  const companyId = req.user?.company_id;
  const userId = req.user?.id;
  if (!companyId || !userId) throw badRequest('No company on this account');
  return { companyId, userId };
};

export async function getRosterRange(req: AuthRequest, res: Response) {
  const { companyId } = sessionOf(req);
  const range = parseRange(req.query.from, req.query.days);
  return ok(res, await RosterWeekService.getRange(companyId, range));
}

export async function createRosterShift(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  return ok(
    res,
    await RosterWeekService.createShift(companyId, userId, req.body ?? {}),
    201,
  );
}
