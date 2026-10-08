import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { RosterWeekService, parseRange } from '../services/roster-week.service';
import { WhyUnfilledService } from '../services/why-unfilled.service';
import { PublishReceiptService } from '../services/publish-receipt.service';
import { RangeSolveService } from '../services/range-solve.service';
import { parseLocalDate } from '../utils/venue-time';
import { badRequest } from '../utils/errors';
import { UTF8_BOM } from '../utils/csv';
import { logger } from '../utils/logger';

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

export async function getWhyUnfilled(req: AuthRequest, res: Response) {
  const { companyId } = sessionOf(req);
  const range = parseRange(req.query.from, req.query.days);
  return ok(res, await WhyUnfilledService.forRange(companyId, range));
}

export async function getStaffNames(req: AuthRequest, res: Response) {
  const { companyId } = sessionOf(req);
  return ok(res, await WhyUnfilledService.staffNames(companyId));
}

/** Receipts for weeks starting between ?from and ?to (local dates). */
export async function listPublishReceipts(req: AuthRequest, res: Response) {
  const { companyId } = sessionOf(req);
  const from = String(req.query.from ?? '');
  const to = String(req.query.to ?? from);
  if (!parseLocalDate(from) || !parseLocalDate(to)) {
    throw badRequest('from and to must be dates like 2026-10-05');
  }
  return ok(res, await PublishReceiptService.list(companyId, from, to));
}

export async function getPublishReceipt(req: AuthRequest, res: Response) {
  const { companyId } = sessionOf(req);
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Invalid receipt id');
  return ok(res, await PublishReceiptService.get(companyId, id));
}

/**
 * The compliance export (#3): receipts for weeks starting in [from, to] as a
 * CSV download. It names staff and their hours, so it is for managers and the
 * owner, is never cached, and each export is logged without its contents.
 */
export async function exportPublishReceipts(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  const rawFrom = String(req.query.from ?? '');
  const rawTo = String(req.query.to ?? rawFrom);
  // Log the dates the service normalised, not the raw query text, so a
  // padded or line-broken value cannot reach the log line.
  const { csv, receiptCount, filename, from, to } =
    await PublishReceiptService.exportCsv(companyId, rawFrom, rawTo);
  logger.info(
    { companyId, userId, from, to, receiptCount },
    'publish receipts exported as csv',
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.send(UTF8_BOM + csv);
}

/** Fill the open shifts in a range, usually a week, across months (#125). */
export async function solveRange(req: AuthRequest, res: Response) {
  const { companyId } = sessionOf(req);
  const range = parseRange(req.body?.from, req.body?.days);
  return ok(res, await RangeSolveService.solve(companyId, range));
}
