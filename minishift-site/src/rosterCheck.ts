/**
 * The illustrative roster check on the home page: one fictional person
 * closing on Tuesday and opening on Wednesday. It shows the documented rest
 * rule (10 hours between days) and the daily cap (12 hours) with the same
 * numbers the product documents. Nothing here is real roster data.
 */

export const DAILY_CAP_HOURS = 12;
export const MONTHLY_CAP_HOURS = 152;
export const REST_REQUIRED_HOURS = 10;

/** Hours since midnight. Tuesday's close is fixed in the illustration. */
export const TUESDAY_START = 15;
export const TUESDAY_END = 23.5;
export const WEDNESDAY_LENGTH = 8;

export const WEDNESDAY_START_MIN = 5;
export const WEDNESDAY_START_MAX = 11;
export const WEDNESDAY_START_STEP = 0.5;
export const WEDNESDAY_START_DEFAULT = 6.5;

export interface RosterCheckResult {
  wednesdayStart: number;
  wednesdayEnd: number;
  tuesdayHours: number;
  wednesdayHours: number;
  restHours: number;
  /** Hours of the required rest window that Wednesday's shift would use. */
  restShortfall: number;
  dailyWithinCap: boolean;
  restWithinRule: boolean;
  refused: boolean;
}

export function checkRoster(wednesdayStart: number): RosterCheckResult {
  const tuesdayHours = TUESDAY_END - TUESDAY_START;
  const wednesdayHours = WEDNESDAY_LENGTH;
  const restHours = 24 - TUESDAY_END + wednesdayStart;
  const restShortfall = Math.max(0, REST_REQUIRED_HOURS - restHours);
  const dailyWithinCap =
    tuesdayHours <= DAILY_CAP_HOURS && wednesdayHours <= DAILY_CAP_HOURS;
  const restWithinRule = restHours >= REST_REQUIRED_HOURS;

  return {
    wednesdayStart,
    wednesdayEnd: wednesdayStart + WEDNESDAY_LENGTH,
    tuesdayHours,
    wednesdayHours,
    restHours,
    restShortfall,
    dailyWithinCap,
    restWithinRule,
    refused: !dailyWithinCap || !restWithinRule,
  };
}

/** 6.5 becomes "6:30am"; 12 becomes "12:00pm"; 0 becomes "12:00am". */
export function formatClock(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  const whole = Math.floor(wrapped);
  const minutes = Math.round((wrapped - whole) * 60);
  const suffix = whole < 12 ? 'am' : 'pm';
  const twelveHour = whole % 12 === 0 ? 12 : whole % 12;
  return `${twelveHour}:${String(minutes).padStart(2, '0')}${suffix}`;
}

/** 7 becomes "7h"; 8.5 becomes "8.5h". */
export function formatHours(hours: number): string {
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}
