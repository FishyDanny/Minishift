import { DAYS_OF_WEEK, ViewMode } from '@shared/types/shift.types';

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

export const getDateRange = (viewMode: ViewMode, currentDate: Date): Date[] => {
  if (viewMode === '1d') return [currentDate];

  if (viewMode === '3d' || viewMode === '7d') {
    const count = viewMode === '3d' ? 3 : 7;
    const start = getStartOfWeek(currentDate);
    const end = new Date(start);
    end.setDate(start.getDate() + count - 1);
    return getDatesBetween(start, end);
  }

  // 1m
  const [start, end] = getMonthRangeWithPadding(currentDate);
  return getDatesBetween(start, end);
};

/**
 * Returns start and end dates for a full month calendar grid.
 * (Includes extra days from previous/next months to fill complete weeks.)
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

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const endOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
