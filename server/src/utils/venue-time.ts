import {
  localDateParts,
  utcOffsetHoursFor,
  type LocalDateParts,
} from './timezone';

/**
 * Wall-clock arithmetic on the venue's own calendar, daylight saving included.
 *
 * The rest of the server mostly needed "which local day is this instant on",
 * which utils/timezone.ts answers. Scheduling also needs the reverse: "what
 * instant is 06:00 on Monday 5 October in Sydney", and "where does October
 * start and end". Both depend on the offset *on that date*, not today's, and
 * getting that wrong is how a roster generated in late September (AEST, +10)
 * put every October shift (AEDT, +11) an hour out.
 *
 * Everything here computes the offset for the date in question. Nothing
 * reads the server's own timezone.
 */

export type { LocalDateParts };

const pad = (n: number): string => String(n).padStart(2, '0');

/** "2026-10-05" for a local date. */
export const formatLocalDate = (d: LocalDateParts): string =>
  `${d.year}-${pad(d.month)}-${pad(d.day)}`;

/** Parse "2026-10-05" into its parts. Returns null for anything else. */
export function parseLocalDate(value: string): LocalDateParts | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const parts = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  const check = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  if (
    check.getUTCFullYear() !== parts.year ||
    check.getUTCMonth() !== parts.month - 1 ||
    check.getUTCDate() !== parts.day
  ) {
    return null;
  }
  return parts;
}

/** Calendar arithmetic on a local date. Pure date maths, no timezone. */
export function addLocalDays(d: LocalDateParts, days: number): LocalDateParts {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + days));
  return {
    year: t.getUTCFullYear(),
    month: t.getUTCMonth() + 1,
    day: t.getUTCDate(),
  };
}

/** 1 = Monday ... 7 = Sunday, for a local date. */
export function isoWeekday(d: LocalDateParts): number {
  const dow = new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

/**
 * The instant at which the venue's clock reads `hour:minute` on `date`.
 *
 * The offset is looked up at a first guess of the instant and then again at
 * the corrected instant, which settles on the right side of a daylight-saving
 * change. For a wall time that does not exist (02:30 on the spring-forward
 * morning) this lands an hour later, which is what a person means by it.
 */
export function venueInstant(
  timeZone: string,
  date: LocalDateParts,
  hour = 0,
  minute = 0,
): Date {
  const asIfUtc = Date.UTC(date.year, date.month - 1, date.day, hour, minute);
  const firstOffset = utcOffsetHoursFor(timeZone, new Date(asIfUtc));
  let instant = asIfUtc - firstOffset * 3_600_000;
  const secondOffset = utcOffsetHoursFor(timeZone, new Date(instant));
  if (secondOffset !== firstOffset) {
    instant = asIfUtc - secondOffset * 3_600_000;
  }
  return new Date(instant);
}

/** Today's date on the venue's clock. */
export const venueToday = (timeZone: string, now: Date = new Date()) =>
  localDateParts(now, timeZone);

/**
 * The Monday that starts next week on the venue's clock. On a Sunday that is
 * tomorrow; on a Monday it is a week away, because this week has started.
 */
export function nextVenueMonday(
  timeZone: string,
  now: Date = new Date(),
): LocalDateParts {
  const today = venueToday(timeZone, now);
  const daysAhead = 8 - isoWeekday(today);
  return addLocalDays(today, daysAhead);
}

/**
 * The seven local days starting on the venue-local date of `start`: from local
 * midnight on that day to 1 ms before local midnight seven days later. The
 * week daylight saving starts in is 167 hours long and the week it ends in is
 * 169, so adding 7 x 24 hours to the start takes in the next Monday's first
 * hour, or drops the last hour of Sunday.
 */
export function venueWeek(
  start: Date,
  timeZone: string,
): { start: Date; end: Date } {
  const first = localDateParts(start, timeZone);
  const next = venueInstant(timeZone, addLocalDays(first, 7));
  return {
    start: venueInstant(timeZone, first),
    end: new Date(next.getTime() - 1),
  };
}

/** The Monday of the week containing `date`. */
export function mondayOf(date: LocalDateParts): LocalDateParts {
  return addLocalDays(date, 1 - isoWeekday(date));
}

/**
 * The instants bounding a calendar month on the venue's clock:
 * [local midnight on the 1st, local midnight on the 1st of the next month).
 * October in Sydney starts at +10 and ends at +11, so the two ends really do
 * use different offsets.
 */
export function venueMonthBounds(
  timeZone: string,
  year: number,
  month: number,
): { start: Date; end: Date } {
  const next =
    month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return {
    start: venueInstant(timeZone, { year, month, day: 1 }),
    end: venueInstant(timeZone, { ...next, day: 1 }),
  };
}

/** The offset in force at the start of a local month, in hours east of UTC. */
export function venueOffsetAtMonthStart(
  timeZone: string,
  year: number,
  month: number,
): number {
  return utcOffsetHoursFor(
    timeZone,
    venueMonthBounds(timeZone, year, month).start,
  );
}

/** The local month (year, month) an instant falls in. */
export function venueMonthOf(
  instant: Date | string,
  timeZone: string,
): { year: number; month: number } {
  const { year, month } = localDateParts(instant, timeZone);
  return { year, month };
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>();

/** "06:00" for an instant on the venue's clock (24-hour). */
export function venueTimeOfDay(
  instant: Date | string,
  timeZone: string,
): string {
  let dtf = timeFormatters.get(timeZone);
  if (!dtf) {
    try {
      dtf = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      });
    } catch {
      dtf = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      });
    }
    timeFormatters.set(timeZone, dtf);
  }
  const parts = dtf.formatToParts(new Date(instant));
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour}:${minute}`;
}

/** "2026-10-05" for an instant on the venue's clock. */
export const venueDateOf = (instant: Date | string, timeZone: string): string =>
  formatLocalDate(localDateParts(instant, timeZone));

/** Parse "HH:MM" (24-hour). Returns null for anything else. */
export function parseTimeOfDay(
  value: string,
): { hour: number; minute: number } | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!m) return null;
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

const stampFormatters = new Map<string, Intl.DateTimeFormat>();

/**
 * "2026-10-04 21:15 GMT+11" for an instant on the venue's clock: date, time
 * and the offset that applied then, so a row in an export reads the same in
 * any timezone. An unknown zone falls back to UTC.
 */
export function venueStamp(instant: Date | string, timeZone: string): string {
  let dtf = stampFormatters.get(timeZone);
  if (!dtf) {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'shortOffset',
    };
    try {
      dtf = new Intl.DateTimeFormat('en-CA', { ...options, timeZone });
    } catch {
      dtf = new Intl.DateTimeFormat('en-CA', {
        ...options,
        timeZone: 'UTC',
      });
    }
    stampFormatters.set(timeZone, dtf);
  }
  const parts = dtf.formatToParts(new Date(instant));
  const get = (type: string): string =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')} ${get('timeZoneName')}`;
}
