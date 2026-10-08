import type { Response } from 'express';
import type { AuthRequest } from '../types/auth-request';
import {
  MAX_PAGE_SIZE,
  NotificationService,
  PAGE_SIZE,
} from '../services/notification.service';
import { badRequest } from '../utils/errors';

/** Company and person always come from the session, never the request. */
const sessionOf = (req: AuthRequest): { companyId: string; userId: string } => {
  const companyId = req.user?.company_id;
  const userId = req.user?.id;
  if (!companyId || !userId) throw badRequest('No company on this account');
  return { companyId, userId };
};

const ok = (res: Response, data: unknown) =>
  res.status(200).json({ success: true, data });

/** The signed-in person's own notifications, newest first. */
export async function listNotifications(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  const limit =
    req.query.limit === undefined ? PAGE_SIZE : Number(req.query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw badRequest(`limit must be 1 to ${MAX_PAGE_SIZE}`);
  }
  const before =
    typeof req.query.before === 'string' && req.query.before !== ''
      ? req.query.before
      : null;
  if (before !== null && Number.isNaN(Date.parse(before))) {
    throw badRequest('before must be a date and time');
  }
  return ok(
    res,
    await NotificationService.list(companyId, userId, before, limit),
  );
}

/** Just the number, which the bell asks for every minute. */
export async function unreadCount(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  return ok(res, {
    unread: await NotificationService.unreadCount(companyId, userId),
  });
}

export async function readNotification(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  await NotificationService.markRead(companyId, userId, req.params.id);
  return ok(res, { read: true });
}

export async function readAllNotifications(req: AuthRequest, res: Response) {
  const { companyId, userId } = sessionOf(req);
  return ok(res, {
    marked: await NotificationService.markAllRead(companyId, userId),
  });
}
