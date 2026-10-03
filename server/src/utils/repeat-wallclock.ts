import { utcOffsetHoursFor } from './timezone';
import { venueInstant, venueTimeOfDay } from './venue-time';

const HOUR_MS = 3_600_000;

/**
 * Wall-clock helpers for repeated availability, and the read-side correction
 * for rows written before repeats were expanded on the venue's clock.
 *
 * A "wall clock" here is a Date whose UTC fields hold the venue's local date
 * and time: 06:00 on Mon 5 Oct in Sydney is held as 2026-10-05T06:00Z. Day,
 * week and month arithmetic on those fields is plain calendar arithmetic with
 * no daylight saving in it, and converting back to a real instant looks up
 * the offset for that date. That is how a daily 06:00 window stays at 06:00
 * after the clocks change.
 */

/** The venue's wall clock at `instant`, held in the UTC fields of a Date. */
export function toVenueWallClock(instant: Date, timeZone: string): Date {
  return new Date(
    instant.getTime() + utcOffsetHoursFor(timeZone, instant) * HOUR_MS,
  );
}

/**
 * The instant at which the venue's clock reads `wall`. A wall time that does
 * not exist (02:30 on the spring-forward morning) lands an hour later, as in
 * venueInstant.
 */
export function fromVenueWallClock(wall: Date, timeZone: string): Date {
  const minuteStart = venueInstant(
    timeZone,
    {
      year: wall.getUTCFullYear(),
      month: wall.getUTCMonth() + 1,
      day: wall.getUTCDate(),
    },
    wall.getUTCHours(),
    wall.getUTCMinutes(),
  );
  return new Date(
    minuteStart.getTime() +
      wall.getUTCSeconds() * 1000 +
      wall.getUTCMilliseconds(),
  );
}

/** Calendar days added to a wall clock. */
export function addWallDays(wall: Date, days: number): Date {
  const next = new Date(wall.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

/**
 * Calendar months added to a wall clock, clamped to the last day of a shorter
 * month (31 Jan + 1 month = 28 Feb), as date-fns addMonths does.
 */
export function addWallMonths(wall: Date, months: number): Date {
  const targetMonth = wall.getUTCMonth() + months;
  const lastDay = new Date(
    Date.UTC(wall.getUTCFullYear(), targetMonth + 1, 0),
  ).getUTCDate();
  const next = new Date(wall.getTime());
  next.setUTCDate(1);
  next.setUTCMonth(targetMonth);
  next.setUTCDate(Math.min(wall.getUTCDate(), lastDay));
  return next;
}

/** Saturday or Sunday on the venue's clock. */
export const isWallWeekend = (wall: Date): boolean =>
  wall.getUTCDay() === 0 || wall.getUTCDay() === 6;

/**
 * Put a repeated availability window back on its parent's wall clock.
 *
 * Until 4 October 2026, availability.service expanded a repeating window by
 * adding whole days, weeks or months in UTC. Across a daylight-saving change
 * that moved the local time: a daily 06:00 window entered on 1 October in
 * Sydney (AEST, +10) was stored as 07:00 local from 4 October (AEDT, +11),
 * and the scheduler treated that person as unavailable for the 06:00 open
 * they asked for. The expansion now steps in venue-local days, but rows
 * written before then are still in the database with the drift.
 *
 * So a child is moved only when it needs it: one already on the parent's
 * wall clock is returned unchanged, and one an offset change away from it is
 * moved by the difference between the offset at the parent's start and at
 * the child's start. Anything else (no parent, the same offset, or a move
 * that would not restore the parent's time of day) is returned unchanged.
 */
export function realignToParent(
  child: { start: Date; end: Date },
  parentStart: Date | null,
  timeZone: string,
): { start: Date; end: Date } {
  if (!parentStart) return child;
  const drift =
    utcOffsetHoursFor(timeZone, child.start) -
    utcOffsetHoursFor(timeZone, parentStart);
  if (drift === 0) return child;

  const parentClock = venueTimeOfDay(parentStart, timeZone);
  if (venueTimeOfDay(child.start, timeZone) === parentClock) return child;

  const ms = drift * HOUR_MS;
  const moved = {
    start: new Date(child.start.getTime() - ms),
    end: new Date(child.end.getTime() - ms),
  };
  return venueTimeOfDay(moved.start, timeZone) === parentClock ? moved : child;
}
