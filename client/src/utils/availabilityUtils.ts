import { AvailabilityEntry, RepeatOptions } from '@shared/types';
import {
  checkPast,
  doesOverlap,
  endOfDay,
  generateRepeats,
  startOfDay,
} from './dateUtils';

/**
 * Sorts the availabilities for list view display
 * @param availabilities
 * @param currentDate
 * @returns Sorted list of availabilities with active first
 */
export const sortAvailabilities = (
  availabilities: AvailabilityEntry[],
  currentDate: Date,
): AvailabilityEntry[] => {
  const filtered = filterCurrentMonth(availabilities, currentDate);

  const active = filtered
    .filter((a) => isActiveAvailability(a, currentDate))
    .sort((a, b) => a.date_start.getTime() - b.date_start.getTime());

  const inactive = filtered
    .filter((a) => !isActiveAvailability(a, currentDate))
    .sort((a, b) => a.date_start.getTime() - b.date_start.getTime());

  return [...active, ...inactive];
};

/**
 * Filters availabilities to only those that overlap the current month
 * @param availabilities - list of AvailabilityEntry
 * @param currentDate - the reference date
 * @returns filtered array of AvailabilityEntry
 */
export const filterCurrentMonth = (
  availabilities: AvailabilityEntry[],
  currentDate: Date,
): AvailabilityEntry[] => {
  const monthStart = startOfDay(
    new Date(currentDate.getFullYear(), currentDate.getMonth(), 1),
  );
  const monthEnd = endOfDay(
    new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0),
  );

  return availabilities.filter(
    (a) =>
      endOfDay(a.date_end) >= monthStart &&
      startOfDay(a.date_start) <= monthEnd,
  );
};

/**
 * Returns true if an availability is considered active (i.e. ends after today)
 * @param availability
 * @param today optional, defaults to current date
 */
export const isActiveAvailability = (
  availability: AvailabilityEntry,
  today: Date = new Date(),
): boolean => {
  const todayStart = startOfDay(today);
  return startOfDay(availability.date_end) > todayStart;
};

/**
 *
 * @param baseAvailability
 * @returns {AvailabilityEntry[]} `entries` array containing all the repeated availabilities
 */
export const generateRepeatAvailabilities = (
  baseAvailability: AvailabilityEntry,
): AvailabilityEntry[] => {
  const { date_start, date_end, repeat, repeatEnd } = baseAvailability;

  const repeats = generateRepeats(
    new Date(date_start),
    new Date(date_end),
    repeat,
    repeatEnd ? new Date(repeatEnd) : undefined,
  );

  return repeats.map(({ startDate, endDate }) => ({
    ...baseAvailability,
    id: crypto.randomUUID(),
    date_start: startDate,
    date_end: endDate,
    created_at: baseAvailability.created_at,
    employee_id: baseAvailability.employee_id,
  }));
};

export function validateAvailability(
  startDate: Date | null,
  endDate: Date | null,
  startTime: string,
  endTime: string,
  fullDay: boolean,
  repeatEnd: Date | null,
): string | null {
  if (!startDate || !endDate) return 'Start date and end date are required';
  if (checkPast(startDate) || checkPast(endDate))
    return 'Can only create availabilities for future dates';
  if (startDate > endDate)
    return 'Start date must be before or equal to end date';
  if (
    !fullDay &&
    startDate.toDateString() === endDate.toDateString() &&
    startTime > endTime
  )
    return 'Start time must be before end time for the same day';
  if (repeatEnd && repeatEnd < endDate)
    return 'Repeat date must be after or equal to the end date';
  return null;
}

export function buildAvailabilities(
  startDate: Date,
  endDate: Date,
  startTime: string,
  endTime: string,
  fullDay: boolean,
  repeat: RepeatOptions,
  repeatEnd: Date | null,
  createdAt: Date,
  employeeId: string,
  parentId: string | null,
): AvailabilityEntry[] {
  const base: AvailabilityEntry = {
    id: crypto.randomUUID(),
    date_start: startDate,
    date_end: endDate,
    time_start: startTime,
    time_end: endTime,
    full_day: fullDay,
    repeat,
    repeatEnd: repeatEnd || undefined,
    created_at: createdAt,
    employee_id: employeeId,
    parent_id: parentId || undefined,
  };
  return generateRepeatAvailabilities(base);
}

export function hasOverlap(
  existing: AvailabilityEntry[],
  newEntries: AvailabilityEntry[],
): boolean {
  return newEntries.some((entry) =>
    existing.some((a) => doesOverlap(a, entry)),
  );
}
