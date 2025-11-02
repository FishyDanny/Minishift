import { ViewMode } from '@shared/types/shift.types';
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
): { startString: string; endString: string } => {
  const year = selectedDate.getFullYear();
  const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const day = String(selectedDate.getDate()).padStart(2, '0');

  return {
    startString: `${year}-${month}-${day}T${start}:00`, // local time
    endString: `${year}-${month}-${day}T${end}:00`,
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
