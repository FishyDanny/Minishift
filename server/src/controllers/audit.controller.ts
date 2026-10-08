import type { Response } from 'express';
import type { AuthRequest } from '../types/auth-request';
import { AuditQueryService } from '../services/audit-query.service';
import { badRequest } from '../utils/errors';
import { UTF8_BOM } from '../utils/csv';
import { logger } from '../utils/logger';

/** Company and person always come from the session, never the request. */
const sessionOf = (req: AuthRequest): { companyId: string; userId: string } => {
  const companyId = req.user?.company_id;
  const userId = req.user?.id;
  if (!companyId || !userId) throw badRequest('No company on this account');
  return { companyId, userId };
};

/** One page of the audit trail, newest first. */
export async function listShiftEvents(req: AuthRequest, res: Response) {
  const { companyId } = sessionOf(req);
  const page = await AuditQueryService.list(companyId, req.query);
  return res.status(200).json({ success: true, data: page });
}

/**
 * The audit trail as a CSV download. It names staff and what was done to
 * their shifts, so it is for managers and the owner, is never cached, and
 * each export is logged without its contents.
 */
export async function exportShiftEvents(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  const { csv, rowCount } = await AuditQueryService.exportCsv(
    companyId,
    req.query,
  );
  logger.info({ companyId, userId, rowCount }, 'audit trail exported as csv');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="shift-audit-trail.csv"',
  );
  res.setHeader('Cache-Control', 'no-store');
  return res.send(UTF8_BOM + csv);
}
