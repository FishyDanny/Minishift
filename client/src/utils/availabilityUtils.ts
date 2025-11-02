import { AvailabilityEntry, RepeatOptions } from '@shared/types';
import { checkPast, endOfDay, startOfDay } from './dateUtils';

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
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const inactive = filtered
    .filter((a) => !isActiveAvailability(a, currentDate))
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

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
      endOfDay(new Date(a.end)) >= monthStart &&
      startOfDay(new Date(a.start)) <= monthEnd,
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
  return startOfDay(new Date(availability.end)) > todayStart;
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
