import { DAYS_OF_WEEK, ViewMode } from '@shared/types/shift.types';
import {
  RepeatOptions,
  AvailabilityEntry,
} from '@shared/types/availability.types';

/**
 * Returns all dates between two Date objects (inclusive).
 */
export const getDatesBetween = (start: Date, end: Date): Date[] => {
  const days: Date[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
};

/**
 * Returns the Sunday of the week for a given date.
 */
export const getStartOfWeek = (date: Date): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d;
};

/**
 * Returns the Saturday of the week for a given date.
 */
export const getEndOfWeek = (date: Date): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + (6 - d.getDay()));
  return d;
};

/**
 *
 * @param viewMode - enum: 1d | 3d | 7d | 1m
 * @param currentDate
 * @returns date ranges for different viewmodes
 */
export const getDateRange = (viewMode: ViewMode, currentDate: Date): Date[] => {
  if (viewMode === '1d') return [currentDate];

  if (viewMode === '3d' || viewMode === '7d') {
    const count = viewMode === '3d' ? 3 : 7;
    const start = getStartOfWeek(currentDate);
    const end = new Date(start);
    end.setDate(start.getDate() + count - 1);
    return getDatesBetween(start, end);
  }

  const [start, end] = getMonthRangeWithPadding(currentDate);
  return getDatesBetween(start, end);
};

/**
 *
 * @param date
 * @returns date range for monthly calendar view with padding i.e the extra days from prev/next month to complete the first/last weeks
 */
export const getMonthRangeWithPadding = (date: Date): [Date, Date] => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  return [getStartOfWeek(firstDay), getEndOfWeek(lastDay)];
};

/**
 *
 * @param date
 * @returns {boolean} true if date is today
 */
export const isToday = (date: Date, today: Date) => {
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
};

/**
 *
 * @param date
 * @returns {boolean} true if is current month
 */
export const isCurrentMonth = (date: Date, currentDate: Date) => {
  return (
    date.getMonth() === currentDate.getMonth() &&
    date.getFullYear() === currentDate.getFullYear()
  );
};

/**
 *
 * @param date
 * @returns checks if the given `date` is before or equal to todays date
 */
export const checkPast = (date: Date): boolean => {
  const today = startOfDay(new Date());
  return endOfDay(date) <= endOfDay(today);
};

/**
 * Converts a string to time in 12-hour format with AM/PM
 * @param dateString
 * @returns `string` time in 12-hr fomrmat with AM/PM
 */
export const formatTime = (dateString: string): string => {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Converts a  `Date` into a string showing the weekday, month and date
 * @param date
 * @returns `string` showing the date
 */
export const formatDate = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

export const getShiftTimestamps = (
  selectedDate: Date,
  start: string,
  end: string,
): {
  dateString: string;
  startTimestamp: Date;
  endTimestamp: Date;
} => {
  const localMidnight = new Date(
    selectedDate.getFullYear(),
    selectedDate.getMonth(),
    selectedDate.getDate(),
    0,
    0,
    0,
  );

  const dateString =
    localMidnight.getFullYear() +
    '-' +
    String(localMidnight.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(localMidnight.getDate()).padStart(2, '0');

  const startTimestamp = new Date(`${dateString}T${start}:00`);
  const endTimestamp = new Date(`${dateString}T${end}:00`);

  return {
    dateString,
    startTimestamp,
    endTimestamp,
  };
};

/**
 *
 * @param d
 * @returns 12AM of the given date
 */
export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 *
 * @param d
 * @returns 11:59:59PM of the given date
 */
export const endOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);

export const formatDateForInput = (date: Date | null): string =>
  date instanceof Date && !isNaN(date.getTime())
    ? date.toISOString().substring(0, 10)
    : '';

export const parseDateFromInput = (value: string): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
};

export const doesOverlap = (a: AvailabilityEntry, b: AvailabilityEntry) => {
  const aStart = new Date(`${a.date_start.toDateString()} ${a.time_start}`);
  const aEnd = new Date(`${a.date_end.toDateString()} ${a.time_end}`);
  const bStart = new Date(`${b.date_start.toDateString()} ${b.time_start}`);
  const bEnd = new Date(`${b.date_end.toDateString()} ${b.time_end}`);

  return aStart < bEnd && aEnd > bStart;
};

/**
 * Generates an array of repeating dates based on repeat option
 *
 * @param startDate
 * @param endDate
 * @param repeat - The repeat option (None | Daily | Weekly | Monthly
 * @param repeatEnd - The final date to stop repeating (inclusive)
 * @returns An array of { startDate, endDate }
 */
export const generateRepeats = (
  startDate: Date,
  endDate: Date,
  repeat: RepeatOptions,
  repeatEnd?: Date,
): { startDate: Date; endDate: Date }[] => {
  if (repeat === RepeatOptions.None) {
    return [{ startDate, endDate }];
  }

  const results: { startDate: Date; endDate: Date }[] = [];
  let currentStart = new Date(startDate);
  let currentEnd = new Date(endDate);
  const limit = repeatEnd ? new Date(repeatEnd) : new Date(endDate);

  const addDays = (date: Date, days: number) =>
    new Date(date.getTime() + days * 24 * 60 * 60 * 1000);

  while (currentStart <= limit) {
    results.push({
      startDate: new Date(currentStart),
      endDate: new Date(currentEnd),
    });

    switch (repeat) {
      case RepeatOptions.Daily:
        currentStart = addDays(currentStart, 1);
        currentEnd = addDays(currentEnd, 1);
        break;
      case RepeatOptions.Weekly:
        currentStart = addDays(currentStart, 7);
        currentEnd = addDays(currentEnd, 7);
        break;
      case RepeatOptions.Fortnightly:
        currentStart = addDays(currentStart, 14);
        currentEnd = addDays(currentEnd, 14);
        break;
      case RepeatOptions.Monthly:
        currentStart = new Date(
          currentStart.setMonth(currentStart.getMonth() + 1),
        );
        currentEnd = new Date(currentEnd.setMonth(currentEnd.getMonth() + 1));
        break;
      default:
        return results;
    }
  }
  return results;
};
