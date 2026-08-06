import { Shift } from '../../../shared/types/shift.types';

/** Calendar date of an instant, as read in a particular venue's timezone. */
interface LocalDateParts {
  year: number;
  month: number;
  day: number;
}

// Building an Intl formatter is not free and these run inside a filter over
// every shift an employee holds, so keep one per zone.
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) return cached;

  let dtf: Intl.DateTimeFormat;
  try {
    dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    // Unknown zone: read the instant in UTC rather than silently falling back
    // to the server's, which is what these helpers exist to avoid.
    dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }
  formatters.set(timeZone, dtf);
  return dtf;
}

/**
 * The calendar date an instant falls on in the venue's timezone.
 *
 * Date#getFullYear and friends read the *server's* timezone, so a backend
 * container running in UTC would split an Australian venue's day at 11am
 * local -- putting the two halves of a single evening shift on different days
 * for the daily cap, and treating a genuine overnight break as within-day.
 */
function localDateParts(
  value: string | Date,
  timeZone: string,
): LocalDateParts {
  const parts = formatterFor(timeZone).formatToParts(new Date(value));
  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function isSameDay(a: Shift, b: Shift, timeZone: string): boolean {
  const left = localDateParts(a.time_start, timeZone);
  const right = localDateParts(b.time_start, timeZone);
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day
  );
}

export function isSameMonth(a: Shift, b: Shift, timeZone: string): boolean {
  const left = localDateParts(a.time_start, timeZone);
  const right = localDateParts(b.time_start, timeZone);
  return left.year === right.year && left.month === right.month;
}

export function getShiftLength(shift: Shift): number {
  return (
    (new Date(shift.time_end).getTime() -
      new Date(shift.time_start).getTime()) /
    (1000 * 60 * 60)
  );
}

export function getRestLength(after: Shift, before: Shift): number {
  return (
    (new Date(after.time_start).getTime() -
      new Date(before.time_end).getTime()) /
    (1000 * 60 * 60)
  );
}
