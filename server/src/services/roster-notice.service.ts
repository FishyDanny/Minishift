import type { Shift } from '../../../shared/types/shift.types';
import type { RosterNoticeSummary } from '../../../shared/types/roster.types';
import {
  getNoticeRecipients,
  getVenueName,
  type NoticeRecipient,
} from '../data-access/roster-notice.repository';
import { EmailService, type EmailMessage } from './email.service';
import {
  appUrl,
  rosterPublishedEmail,
  type RosterNoticeShift,
} from './email-templates';
import { venueDateOf, venueTimeOfDay } from '../utils/venue-time';
import { logger } from '../utils/logger';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** "2026-10-05" -> "Mon 5 Oct". The date is already on the venue's calendar. */
export function dayLabel(localDate: string): string {
  const [y, m, d] = localDate.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[weekday]} ${d} ${MONTHS[m - 1]}`;
}

/**
 * One message per rostered person, listing their shifts in the week on the
 * venue's clock. Pure, so what staff are told can be tested without a
 * database. Open shifts and sample staff produce nothing.
 */
export function buildRosterNotices(input: {
  shifts: readonly Shift[];
  recipients: readonly NoticeRecipient[];
  venueName: string;
  timeZone: string;
  weekStart: Date;
  appUrl: string;
}): EmailMessage[] {
  const byId = new Map(input.recipients.map((r) => [r.id, r]));
  const shiftsByPerson = new Map<string, RosterNoticeShift[]>();

  const ordered = [...input.shifts].sort(
    (a, b) =>
      new Date(a.time_start).getTime() - new Date(b.time_start).getTime(),
  );
  for (const s of ordered) {
    if (!s.employee_id) continue;
    const who = byId.get(s.employee_id);
    if (!who || who.is_sample) continue;
    const list = shiftsByPerson.get(who.id) ?? [];
    list.push({
      day: dayLabel(venueDateOf(s.time_start, input.timeZone)),
      start: venueTimeOfDay(s.time_start, input.timeZone),
      end: venueTimeOfDay(s.time_end, input.timeZone),
    });
    shiftsByPerson.set(who.id, list);
  }

  const weekLabel = dayLabel(venueDateOf(input.weekStart, input.timeZone));
  const messages: EmailMessage[] = [];
  for (const [id, shifts] of shiftsByPerson) {
    const who = byId.get(id) as NoticeRecipient;
    messages.push({
      kind: 'roster_published',
      to: who.email,
      ...rosterPublishedEmail({
        firstName: who.first_name,
        venueName: input.venueName,
        weekLabel,
        shifts,
        appUrl: input.appUrl,
      }),
    });
  }
  return messages;
}

export class RosterNoticeService {
  /**
   * Tell everyone rostered in a just-published week what their shifts are.
   *
   * Runs after the publish has committed. It never throws: a roster that went
   * out must stay out even if the mail step fails, so a failure is logged and
   * reported as zero notices.
   */
  static async notifyPublished(input: {
    companyId: string;
    shifts: readonly Shift[];
    timeZone: string;
    weekStart: Date;
  }): Promise<RosterNoticeSummary> {
    const emailEnabled = EmailService.enabled();
    try {
      const ids = Array.from(
        new Set(
          input.shifts
            .map((s) => s.employee_id)
            .filter((id): id is string => Boolean(id)),
        ),
      );
      const [recipients, venueName] = await Promise.all([
        getNoticeRecipients(input.companyId, ids),
        getVenueName(input.companyId),
      ]);
      const messages = buildRosterNotices({
        shifts: input.shifts,
        recipients,
        venueName,
        timeZone: input.timeZone,
        weekStart: input.weekStart,
        appUrl: appUrl(),
      });
      let prepared = 0;
      for (const m of messages) {
        const result = await EmailService.send(m);
        if (result.accepted) prepared += 1;
      }
      return { staffNotified: prepared, emailEnabled };
    } catch (err) {
      logger.error({ err }, 'roster notices failed after publish');
      return { staffNotified: 0, emailEnabled };
    }
  }
}
