import {
  AvailabilityEntry,
  DefaultWorkTimes,
  RepeatOptions,
} from '@shared/types';
import { checkPast, endOfDay, getDate, getTime, startOfDay } from './dateUtils';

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
  const filtered = filterCurrentMonthForList(availabilities, currentDate);

  const active = filtered
    .filter((a) => isActiveAvailability(a))
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const inactive = filtered
    .filter((a) => !isActiveAvailability(a))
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
 * @param referenceDate optional, defaults to current date
 */
export const isActiveAvailability = (
  availability: AvailabilityEntry,
  referenceDate: Date = new Date(),
): boolean => {
  const refStart = new Date(referenceDate);
  refStart.setDate(referenceDate.getDate() + 1);
  return startOfDay(new Date(availability.end)) > refStart;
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

interface AvailabilityFormState {
  startDate: Date | null;
  endDate: Date | null;
  startTime: string;
  endTime: string;
  fullDay: boolean;
  repeat: RepeatOptions;
  repeatEnd: Date | null;
  multiDay: boolean;
}

export const getInitialAvailabilityState = (
  date: Date | null,
  availability?: AvailabilityEntry | null,
): AvailabilityFormState => {
  if (availability) {
    const start = new Date(getDate(availability.start));
    const end = new Date(getDate(availability.end));

    return {
      startDate: start,
      endDate: end,
      startTime: getTime(availability.start),
      endTime: getTime(availability.end),
      fullDay: availability.full_day,
      repeat: availability.repeat || RepeatOptions.None,
      repeatEnd: availability.repeat_end
        ? new Date(getDate(availability.repeat_end))
        : null,
      multiDay: start.toDateString() !== end.toDateString(),
    };
  }

  if (date) {
    return {
      startDate: date,
      endDate: date,
      startTime: DefaultWorkTimes.start,
      endTime: DefaultWorkTimes.end,
      fullDay: false,
      repeat: RepeatOptions.None,
      repeatEnd: null,
      multiDay: false,
    };
  }

  return {
    startDate: null,
    endDate: null,
    startTime: '',
    endTime: '',
    fullDay: false,
    repeat: RepeatOptions.None,
    repeatEnd: null,
    multiDay: false,
  };
};

export const handleFullDayToggle = (
  checked: boolean,
  setStartTime: (_val: string) => void,
  setEndTime: (_val: string) => void,
) => {
  if (checked) {
    setStartTime(DefaultWorkTimes.dayStart);
    setEndTime(DefaultWorkTimes.dayEnd);
  } else {
    setStartTime(DefaultWorkTimes.start);
    setEndTime(DefaultWorkTimes.end);
  }
};

export const handleMultiDayToggle = (
  checked: boolean,
  startDate: Date | null,
  setEndDate: (_val: Date | null) => void,
) => {
  if (!checked && startDate) setEndDate(startDate);
};

export const filterCurrentMonthForList = (
  availabilities: AvailabilityEntry[],
  currentDate: Date,
) => {
  const month = currentDate.getMonth();
  const year = currentDate.getFullYear();

  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0, 23, 59, 59);

  return availabilities.filter((a) => {
    const start = new Date(getDate(a.start));
    const end = new Date(getDate(a.end));

    return start <= monthEnd && end >= monthStart;
  });
};

export const parseDate = (
  input: string | Date | undefined,
  fieldName: string,
): Date => {
  if (!input) throw new Error(`${fieldName} is required`);

  const date = input instanceof Date ? input : new Date(input);

  if (isNaN(date.getTime())) throw new Error(`Invalid ${fieldName}`);

  if (date.getFullYear() < 1900 || date.getFullYear() > 2100)
    throw new Error(`${fieldName} year is out of valid range`);

  return date;
};

export const validateAvailabilityDates = (availability: {
  start: string | Date | undefined;
  end: string | Date | undefined;
  repeat?: string;
  repeat_end?: string | Date | undefined;
}) => {
  const start = parseDate(availability.start, 'start date');
  const end = parseDate(availability.end, 'end date');

  if (end.getTime() < start.getTime())
    throw new Error('End date cannot be before start date');

  if (
    availability.repeat &&
    availability.repeat !== 'None' &&
    availability.repeat_end
  ) {
    const repeatEnd = parseDate(availability.repeat_end, 'repeat end date');

    if (repeatEnd.getTime() <= end.getTime())
      throw new Error(
        'Repeat end date must be after the availability end date',
      );
  }

  return { start, end };
};
