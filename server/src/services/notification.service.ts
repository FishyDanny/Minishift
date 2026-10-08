import {
  CRITICAL_NOTIFICATION_TYPES,
  type NotificationList,
} from '../../../shared/types/notification.types';
import { fetchBidderIdsForShift } from '../data-access/bid.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import { getVenueName } from '../data-access/roster-notice.repository';
import {
  countUnread,
  getManagerIds,
  getRecipients,
  insertNotifications,
  isShiftPublished,
  listForRecipient,
  markAllRead,
  markEmailed,
  markRead,
  purgeNotificationsBefore,
} from '../data-access/notification.repository';
import { AuditService, type RecordedAuditEvent } from './audit.service';
import { EmailService } from './email.service';
import { appUrl, notificationEmail } from './email-templates';
import {
  planNotifications,
  type PlannedNotification,
} from './notification-plan';
import { logger } from '../utils/logger';
import { notFound } from '../utils/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

/**
 * Whether notifications are also emailed. `critical` (the default) emails the
 * outcomes of a trade or bid and changes to a published shift; `off` keeps
 * them in the app only. Production runs the log-only transport until the
 * Resend key is added (#73), so either setting sends nothing today. Danny's
 * decision 1.
 */
export type NotificationEmailMode = 'critical' | 'off';

export function notificationEmailMode(
  env: NodeJS.ProcessEnv = process.env,
): NotificationEmailMode {
  return (env.NOTIFICATION_EMAIL ?? '').trim().toLowerCase() === 'off'
    ? 'off'
    : 'critical';
}

/** The events a notification can come from; others return before any lookup. */
const RELEVANT: ReadonlySet<string> = new Set([
  'shift.assigned',
  'shift.unassigned',
  'shift.cancelled',
  'shift.updated',
  'trade.offered',
  'trade.owner_accepted',
  'trade.owner_rejected',
  'trade.approved',
  'trade.rejected',
]);

export class NotificationService {
  /** Stores planned notifications and emails the critical ones. */
  static async deliver(
    companyId: string,
    planned: ReadonlyArray<PlannedNotification>,
    sourceEventId: number,
  ): Promise<void> {
    if (planned.length === 0) return;
    const added = await insertNotifications(
      planned.map((n) => ({
        ...n,
        companyId,
        sourceEventId,
        recipientId: n.recipientId,
      })),
    );
    if (notificationEmailMode() !== 'critical') return;

    const critical = added.filter((n) =>
      CRITICAL_NOTIFICATION_TYPES.includes(n.type),
    );
    if (critical.length === 0) return;
    const [recipients, venueName] = await Promise.all([
      getRecipients(
        companyId,
        Array.from(new Set(critical.map((n) => n.recipientId))),
      ),
      getVenueName(companyId),
    ]);
    const byId = new Map(recipients.map((r) => [r.id, r]));
    const sent: string[] = [];
    for (const n of critical) {
      const who = byId.get(n.recipientId);
      // Sample staff never receive mail; the transport also refuses their
      // reserved addresses.
      if (!who || who.is_sample) continue;
      const result = await EmailService.send({
        kind: 'notification',
        to: who.email,
        ...notificationEmail({
          firstName: who.first_name || 'there',
          venueName,
          title: n.title,
          body: n.body,
          appUrl: appUrl(),
          link: n.link,
        }),
      });
      if (result.accepted) sent.push(n.id);
    }
    await markEmailed(sent);
  }

  static async list(
    companyId: string,
    userId: string,
    before: string | null,
    limit: number,
  ): Promise<NotificationList> {
    const rows = await listForRecipient(companyId, userId, before, limit + 1);
    const notifications = rows.slice(0, limit);
    const last = notifications[notifications.length - 1];
    return {
      notifications,
      unread: await countUnread(companyId, userId),
      nextBefore: rows.length > limit && last ? last.createdAt : null,
    };
  }

  static unreadCount(companyId: string, userId: string): Promise<number> {
    return countUnread(companyId, userId);
  }

  /** Marks one of the person's own notifications read; 404 if it is not theirs. */
  static async markRead(
    companyId: string,
    userId: string,
    id: string,
  ): Promise<void> {
    if (!UUID.test(id) || !(await markRead(companyId, userId, id))) {
      throw notFound('No such notification');
    }
  }

  static markAllRead(companyId: string, userId: string): Promise<number> {
    return markAllRead(companyId, userId);
  }
}

/** The audit listener: works out who to tell about an event, and tells them. */
export async function notifyForAuditEvent(
  event: RecordedAuditEvent,
): Promise<void> {
  if (!RELEVANT.has(event.type)) return;
  const shiftId =
    event.shiftId === null || event.shiftId === undefined
      ? null
      : Number(event.shiftId);
  const isShift = event.type.startsWith('shift.') && shiftId !== null;
  const [settings, shift, published, bidders, managers] = await Promise.all([
    getCompanySettings(event.companyId),
    isShift ? AuditService.shiftSnapshot(shiftId as number) : null,
    isShift ? isShiftPublished(event.companyId, shiftId as number) : false,
    event.type === 'shift.assigned' && shiftId !== null
      ? fetchBidderIdsForShift(event.companyId, shiftId)
      : [],
    event.type === 'trade.owner_accepted' ? getManagerIds(event.companyId) : [],
  ]);
  const planned = planNotifications(event, {
    shift: shift ? { start: shift.start, end: shift.end } : null,
    shiftPublished: published,
    bidderIds: bidders,
    managerIds: managers,
    timeZone: settings.timezone,
  });
  await NotificationService.deliver(event.companyId, planned, event.id);
}

let registered = false;

/** Subscribes the notifications centre to audit events. Safe to call twice. */
export function registerNotificationListener(): void {
  if (registered) return;
  registered = true;
  AuditService.onRecorded(notifyForAuditEvent);
}

/** Tests only: forget that the listener was registered. */
export function resetNotificationListenerForTests(): void {
  registered = false;
}

/** How long notifications are kept: NOTIFICATION_RETENTION_DAYS, default 90. */
export function notificationRetentionDays(
  env: NodeJS.ProcessEnv = process.env,
): number {
  const days = Number(env.NOTIFICATION_RETENTION_DAYS);
  return Number.isInteger(days) && days >= 7 ? days : 90;
}

/** Deletes notifications past retention, daily, like the audit purge. */
export function startNotificationRetention(): () => void {
  const run = async (): Promise<void> => {
    try {
      const cutoff = new Date(
        Date.now() - notificationRetentionDays() * 86_400_000,
      );
      const purged = await purgeNotificationsBefore(cutoff);
      if (purged > 0) logger.info({ purged }, 'old notifications deleted');
    } catch (err) {
      logger.error({ err }, 'notification retention purge failed');
    }
  };
  const first = setTimeout(() => void run(), 15 * 60_000);
  const daily = setInterval(() => void run(), 86_400_000);
  first.unref();
  daily.unref();
  return () => {
    clearTimeout(first);
    clearInterval(daily);
  };
}
