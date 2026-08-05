import { addDays } from 'date-fns/addDays';
import { ViewMode } from '@shared/types/shift.types';
import { RepeatOptions } from '@shared/types/availability.types';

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
 * Converts a Date or string to time in 12-hour format with AM/PM
 * @param date - Date object or date string
 * @returns `string` time in 12-hr format with AM/PM
 */
export const formatTime = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatDate = (date: Date | string): string => {
  let dateObj: Date;

  if (typeof date === 'string') {
    // If string is "YYYY-MM-DD", create a local Date
    const [year, month, day] = date.split('-').map(Number);
    dateObj = new Date(year, month - 1, day);
  } else {
    dateObj = date;
  }

  return dateObj.toLocaleDateString('en-US', {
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
    startString: `${year}-${month}-${day}T${start}:00`,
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

export const formatDateForInput = (date: Date | null): string => {
  if (!date || isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export const parseDateFromInput = (value: string): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
};
export const getTime = (date: string): string => {
  return date.slice(11, 16);
};

export const getDate = (date: string): string => {
  return date.slice(0, 10);
};

export const combineDateAndTime = (date: string, time: string) => {
  return `${date} ${time}:00+00`;
};

export function shiftDateForRepeat(
  date: Date,
  repeat: RepeatOptions,
): { newDate: Date; message?: string } {
  let newDate = new Date(date);
  let message;
  const day = date.getDay();

  if (repeat === RepeatOptions.Weekday) {
    if (day === 6) {
      newDate = addDays(date, 2);
      message = 'Moved to Monday';
    }
    if (day === 0) {
      newDate = addDays(date, 1);
      message = 'Moved to Monday';
    }
  }
  if (repeat === RepeatOptions.Weekend && day >= 1 && day <= 5) {
    newDate = addDays(date, 6 - day);
    message = 'Moved to Saturday';
  }

  return { newDate, message };
}
