import type { AuditDetail, AuditEvent, AuditEventType } from './audit.types';

/**
 * Plain-English wording for audit events, shared by the audit page and the
 * CSV so both say the same thing. Times are written on the venue's clock.
 */

export const AUDIT_EVENT_LABELS: Record<AuditEventType, string> = {
  'shift.created': 'Shift created',
  'shift.updated': 'Shift changed',
  'shift.assigned': 'Shift assigned',
  'shift.unassigned': 'Shift unassigned',
  'shift.cancelled': 'Shift cancelled',
  'shift.deleted': 'Shift deleted',
  'roster.published': 'Week published',
  'trade.posted': 'Shift posted for trade',
  'trade.post_cancelled': 'Trade post withdrawn',
  'trade.offered': 'Trade offered',
  'trade.owner_accepted': 'Trade accepted by the shift owner',
  'trade.owner_rejected': 'Trade declined by the shift owner',
  'trade.approved': 'Trade approved',
  'trade.rejected': 'Trade rejected',
  'trade.offer_cancelled': 'Trade offer withdrawn',
  'bid.placed': 'Bid placed',
  'bid.withdrawn': 'Bid withdrawn',
};

const ROLE_LABEL: Record<string, string> = {
  employee: 'team member',
  team_leader: 'team leader',
};

const text = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

/**
 * "Mon 5 Oct 06:00" on the venue's clock. Built from the parts rather than
 * from the locale's own pattern, whose punctuation differs between ICU
 * versions, so the words never change under a Node upgrade.
 */
export function clock(
  value: string,
  timeZone: string,
  withDate: boolean,
): string {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const get = (type: string): string =>
    parts.find((p) => p.type === type)?.value ?? '';
  const time = `${get('hour')}:${get('minute')}`;
  return withDate
    ? `${get('weekday')} ${get('day')} ${get('month')} ${time}`
    : time;
}

function when(iso: unknown, timeZone: string): string {
  const value = text(iso);
  return value ? clock(value, timeZone, true) : 'an unknown time';
}

function slot(detail: AuditDetail, timeZone: string): string {
  const start = text(detail.start);
  const end = text(detail.end);
  if (!start || !end) return '';
  return `${when(start, timeZone)} to ${clock(end, timeZone, false)}`;
}

function changeText(detail: AuditDetail, timeZone: string): string {
  const changes = Array.isArray(detail.changes) ? detail.changes : [];
  const pieces = changes.map((c) => {
    const change = c as {
      field?: string;
      from?: string | null;
      to?: string | null;
    };
    const show = (v: string | null | undefined): string => {
      if (v === null || v === undefined || v === '') return 'none';
      return change.field === 'start' || change.field === 'end'
        ? when(v, timeZone)
        : (ROLE_LABEL[v] ?? v);
    };
    return `${change.field} from ${show(change.from)} to ${show(change.to)}`;
  });
  return pieces.join('; ');
}

/** One line saying what happened, with the venue's times. */
export function describeAuditEvent(
  event: Pick<AuditEvent, 'type' | 'detail' | 'subjectLabel'>,
  timeZone: string,
): string {
  const d = event.detail;
  const who = event.subjectLabel ?? 'someone';
  switch (event.type) {
    case 'shift.created': {
      const role = ROLE_LABEL[text(d.roleTag) ?? ''] ?? 'team member';
      return `New ${role} shift, ${slot(d, timeZone)}`.trim();
    }
    case 'shift.updated':
      return changeText(d, timeZone) || 'Details changed';
    case 'shift.assigned':
      return `${text(d.toLabel) ?? who} now has the shift (was ${text(d.fromLabel) ?? 'open'})`;
    case 'shift.unassigned':
      return `${text(d.fromLabel) ?? who} taken off the shift`;
    case 'shift.cancelled':
      return `Cancelled${text(d.start) ? `, ${slot(d, timeZone)}` : ''}`;
    case 'shift.deleted':
      return `Deleted, was ${slot(d, timeZone)}${text(d.employeeId) ? ` (${who})` : ' (open)'}`;
    case 'roster.published':
      return `Week ${text(d.weekStart) ?? ''} to ${text(d.weekEnd) ?? ''}: ${d.shiftsPublished ?? 0} shifts, ${d.violations ?? 0} breaches noted`;
    case 'trade.posted':
      return `${who} offered their shift for trade`;
    case 'trade.post_cancelled':
      return `${who} withdrew their trade post`;
    case 'trade.offered':
      return `${text(d.offeringLabel) ?? 'Someone'} offered a shift to ${text(d.ownerLabel) ?? who}`;
    case 'trade.owner_accepted':
    case 'trade.owner_rejected':
      return `${text(d.ownerLabel) ?? 'The owner'} ${event.type === 'trade.owner_accepted' ? 'accepted' : 'declined'} ${text(d.offeringLabel) ?? 'the'} offer`;
    case 'trade.approved':
      return `${text(d.ownerLabel) ?? who} and ${text(d.offeringLabel) ?? 'the other person'} swapped shifts`;
    case 'trade.rejected':
      return `Rejected${text(d.reason) ? `: ${text(d.reason)}` : ''}`;
    case 'trade.offer_cancelled':
      return `${who} withdrew their offer`;
    case 'bid.placed':
      return `${who} bid on the shift`;
    case 'bid.withdrawn':
      return `${who} withdrew their bid`;
  }
}
