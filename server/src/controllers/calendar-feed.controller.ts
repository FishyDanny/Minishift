import type { Request, Response } from 'express';
import type { AuthRequest } from '../types/auth-request';
import { CalendarFeedService } from '../services/calendar-feed.service';
import { badRequest } from '../utils/errors';

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

/** Company and person always come from the session, never the request. */
const sessionOf = (req: AuthRequest): { companyId: string; userId: string } => {
  const companyId = req.user?.company_id;
  const userId = req.user?.id;
  if (!companyId || !userId) throw badRequest('No company on this account');
  return { companyId, userId };
};

/** Whether the signed-in person has a feed. Never says where it is. */
export async function getFeedStatus(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  return ok(res, await CalendarFeedService.status(companyId, userId));
}

/**
 * Makes the signed-in person's feed, replacing any they had, and answers with
 * its URL. This response is the only place the URL ever appears.
 */
export async function createFeed(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  const link = await CalendarFeedService.rotate(companyId, userId);
  res.setHeader('Cache-Control', 'no-store');
  return ok(res, link, 201);
}

/** Ends the signed-in person's feed. */
export async function deleteFeed(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  return ok(res, {
    revoked: await CalendarFeedService.revoke(companyId, userId),
  });
}

/**
 * The feed itself, for a calendar app. No session: the token in the path is
 * the credential. Every way of not having a feed (unknown, revoked, malformed,
 * plan ended) answers the same 404, with the same body, so nothing can be
 * learned from the difference.
 */
export async function serveFeed(req: Request, res: Response) {
  const result = await CalendarFeedService.render(
    req.params.token,
    req.get('if-none-match'),
  );

  // A URL with a secret in it must not leak through a Referer header or into
  // a search index, whatever it answers.
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (result.kind === 'not_found') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(404).type('text/plain').send('Not found');
  }

  res.setHeader('ETag', result.etag);
  res.setHeader('Cache-Control', 'private, no-cache');
  if (result.kind === 'not_modified') return res.status(304).end();

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'inline; filename="minishift-shifts.ics"',
  );
  return res.send(result.body);
}
