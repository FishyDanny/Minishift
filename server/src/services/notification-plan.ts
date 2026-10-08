import type { AuditDetailValue } from '../../../shared/types/audit.types';
import type { NotificationType } from '../../../shared/types/notification.types';
import type { RecordedAuditEvent } from './audit.service';
import { clock } from '../../../shared/types/audit.text';

/** What the planner may know besides the event, looked up by the caller. */
export interface PlanContext {
  /** The shift as it is now; null if it is gone or could not be read. */
  shift: { start: string; end: string } | null;
  /** Whether the shift's week has been published. */
  shiftPublished: boolean;
  /** Everyone who has bid on the shift. */
  bidderIds: ReadonlyArray<string>;
  /** Managers and the owner. */
  managerIds: ReadonlyArray<string>;
  timeZone: string;
}

export interface PlannedNotification {
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
}

const str = (v: AuditDetailValue | undefined): string | null =>
  typeof v === 'string' && v !== '' ? v : null;

/** "Mon 5 Oct 06:00 to 14:00" on the venue's clock, or "a shift". */
function slot(ctx: PlanContext): string {
  if (!ctx.shift) return 'a shift';
  const start = clock(ctx.shift.start, ctx.timeZone, true);
  return `${start} to ${clock(ctx.shift.end, ctx.timeZone, false)}`;
}

/**
 * Who is told what about an audit event. Pure: every lookup is in the context.
 *
 * Rules that hold throughout: the person who did it is not told about their
 * own action; a change to a shift is only worth telling the holder about once
 * its week is published (before that it is a draft they cannot see); and
 * each message is about the recipient's own shift, trade or bid.
 *
 * A deleted shift is not planned: its row is gone before a listener can ask
 * whether its week was published. Cancelling it is notified.
 */
export function planNotifications(
  event: RecordedAuditEvent,
  ctx: PlanContext,
): PlannedNotification[] {
  const d = event.detail ?? {};
  const actorId = event.actor.profileId;
  const out: PlannedNotification[] = [];
  const tell = (
    recipientId: string | null,
    type: NotificationType,
    title: string,
    body: string,
    link: string | null,
  ): void => {
    if (!recipientId || recipientId === actorId) return;
    if (out.some((n) => n.recipientId === recipientId && n.type === type))
      return;
    out.push({ recipientId, type, title, body, link });
  };

  switch (event.type) {
    case 'shift.assigned': {
      const to = str(d.toEmployeeId);
      const from = str(d.fromEmployeeId);
      const bidders = ctx.bidderIds;
      if (to && bidders.includes(to)) {
        tell(
          to,
          'bid_awarded',
          'You got the shift',
          `You were given the shift you bid on: ${slot(ctx)}.`,
          '/dashboard',
        );
        for (const loser of bidders.filter((b) => b !== to)) {
          tell(
            loser,
            'bid_lost',
            'Bid not successful',
            'The shift you bid on went to someone else.',
            '/bidding',
          );
        }
      } else if (ctx.shiftPublished) {
        tell(
          to,
          'shift_assigned',
          'New shift',
          `You have a new shift: ${slot(ctx)}.`,
          '/dashboard',
        );
      }
      if (from && from !== to && ctx.shiftPublished) {
        tell(
          from,
          'shift_removed',
          'Shift removed',
          `You are no longer on the shift ${slot(ctx)}.`,
          '/dashboard',
        );
      }
      break;
    }
    case 'shift.unassigned':
    case 'shift.cancelled':
      if (ctx.shiftPublished) {
        const cancelled = event.type === 'shift.cancelled';
        tell(
          event.subjectEmployeeId ?? null,
          'shift_removed',
          cancelled ? 'Shift cancelled' : 'Shift removed',
          cancelled
            ? `Your shift ${slot(ctx)} was cancelled.`
            : `You are no longer on the shift ${slot(ctx)}.`,
          '/dashboard',
        );
      }
      break;
    case 'shift.updated':
      if (ctx.shiftPublished) {
        tell(
          event.subjectEmployeeId ?? null,
          'shift_changed',
          'Shift changed',
          `Your shift was changed. It is now ${slot(ctx)}.`,
          '/dashboard',
        );
      }
      break;
    case 'trade.offered':
      tell(
        str(d.ownerId),
        'trade_offer_received',
        'Trade offer',
        `${str(d.offeringLabel) ?? 'Someone'} offered a shift in exchange for yours.`,
        '/shift-trading',
      );
      break;
    case 'trade.owner_accepted':
      for (const manager of ctx.managerIds) {
        tell(
          manager,
          'trade_owner_accepted',
          'Trade needs approval',
          `${str(d.ownerLabel) ?? 'A staff member'} accepted ${str(d.offeringLabel) ?? 'an'} offer. It needs your approval.`,
          '/shift-trading',
        );
      }
      break;
    case 'trade.owner_rejected':
      tell(
        str(d.offeringEmployeeId),
        'trade_rejected',
        'Trade declined',
        'Your trade offer was declined.',
        '/shift-trading',
      );
      break;
    case 'trade.approved':
      for (const person of [str(d.ownerId), str(d.offeringEmployeeId)]) {
        tell(
          person,
          'trade_approved',
          'Trade approved',
          'Your shift trade was approved and the shifts have been swapped.',
          '/dashboard',
        );
      }
      break;
    case 'trade.rejected': {
      const reason = str(d.reason);
      for (const person of [str(d.ownerId), str(d.offeringEmployeeId)]) {
        tell(
          person,
          'trade_rejected',
          'Trade declined',
          `Your shift trade was declined${reason ? `: ${reason}` : '.'}`,
          '/shift-trading',
        );
      }
      break;
    }
    default:
      break;
  }
  return out;
}
