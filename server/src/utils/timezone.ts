/** Calendar date of an instant, as read on a particular venue's clock. */
export interface LocalDateParts {
  year: number;
  month: number;
  day: number;
}

// Building an Intl formatter is not free and localDateParts runs inside a
// filter over every shift an employee holds, so keep one per zone.
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function dateFormatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached = dateFormatters.get(timeZone);
  if (cached) return cached;

  const build = (zone: string): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

  let dtf: Intl.DateTimeFormat;
  try {
    dtf = build(timeZone);
  } catch {
    // Unknown zone: read the instant in UTC rather than the server's, which is
    // the fallback these helpers exist to avoid.
    dtf = build('UTC');
  }
  dateFormatters.set(timeZone, dtf);
  return dtf;
}

/**
 * The calendar date an instant falls on in the venue's timezone.
 *
 * Date#getFullYear and friends read the timezone of the *process*. The backend
 * container runs in UTC, so using them would split an Australian venue's day
 * at 11am local -- putting the two halves of one evening shift on different
 * days, and treating a genuine overnight break as within-day.
 */
export function localDateParts(
  value: string | Date,
  timeZone: string,
): LocalDateParts {
  const parts = dateFormatterFor(timeZone).formatToParts(new Date(value));
  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** True when a shift runs past midnight on the venue's clock. */
export function crossesLocalMidnight(
  start: string | Date,
  end: string | Date,
  timeZone: string,
): boolean {
  const from = localDateParts(start, timeZone);
  const to = localDateParts(end, timeZone);
  return (
    from.year !== to.year || from.month !== to.month || from.day !== to.day
  );
}

/**
 * Current UTC offset of an IANA timezone, in hours east of Greenwich
 * (Australia/Sydney is +10 in winter, +11 in daylight saving).
 *
 * Uses Intl rather than a fixed table so daylight saving is handled: a roster
 * generated in January and one generated in July for the same Sydney venue
 * need different offsets, and hardcoding either would shift every shift by an
 * hour for half the year.
 */
export function utcOffsetHoursFor(
  timeZone: string,
  at: Date = new Date(),
): number {
  try {
    // Format the same instant in UTC and in the target zone, then diff. Taking
    // the parts avoids any dependence on locale string layout.
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = dtf.formatToParts(at);
    const get = (type: Intl.DateTimeFormatPartTypes): number =>
      Number(parts.find((p) => p.type === type)?.value ?? '0');

    const asUtc = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour'),
      get('minute'),
      get('second'),
    );
    // Round rather than mutating `at`, so callers keep the date they passed.
    const diffMinutes = Math.round((asUtc - at.getTime()) / 60000);
    return diffMinutes / 60;
  } catch {
    // Unknown zone: treat as UTC rather than silently using the server's.
    return 0;
  }
}
