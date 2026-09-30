import type { Response } from 'express';
import type { AuthRequest } from '../types/auth-request';

/**
 * The company a request acts for: the one on the session or API key that
 * authenticated it.
 *
 * Never read a company from the query string or body. Handlers used to, and
 * because anyone can register (and becomes admin of their own new company),
 * that let any account read and write every other company's rosters, shifts,
 * availability and staff. A client may still send companyId -- it is ignored.
 */
export const companyOf = (req: AuthRequest): string | null =>
  req.user?.company_id ?? req.apiKey?.companyId ?? null;

/**
 * The signed-in person, for created_by-style columns. An API key has no
 * profile behind it, so this is null for one.
 */
export const actorOf = (req: AuthRequest): string | null =>
  req.user?.id ?? null;

/**
 * companyOf, answering 403 itself when the caller has no company (a profile
 * whose company was deleted). Returns null once it has responded, so a handler
 * reads `const companyId = requireCompany(req, res); if (!companyId) return;`.
 *
 * It responds rather than throwing because most of these handlers are not
 * wrapped in asyncHandler, and a throw outside their try block would leave
 * the request hanging.
 */
export function requireCompany(req: AuthRequest, res: Response): string | null {
  const companyId = companyOf(req);
  if (!companyId) {
    res
      .status(403)
      .json({ success: false, error: 'No company on this account' });
    return null;
  }
  return companyId;
}

/**
 * The answer for an id that is missing *or* belongs to another company. The
 * two must be indistinguishable, or the status code alone tells a caller
 * which ids exist elsewhere.
 */
export function respondNotFound(res: Response, what = 'Not found'): void {
  res.status(404).json({ success: false, error: what });
}
