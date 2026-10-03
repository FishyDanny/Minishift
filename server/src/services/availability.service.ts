import {
  getEmployeesByCompany,
  getAvailabilitiesByEmployeesAndDateRange,
  createAvailability,
  getAvailabilities,
  deleteAvailabilities,
  updateAvailability,
  getAvailabilitiesByEmployee,
  getAvailabilitySeries,
} from '../data-access/availability.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../shared/types/availability.types';
import { DEFAULT_TIMEZONE } from '../../../shared/types/settings.types';
import {
  addWallDays,
  addWallMonths,
  fromVenueWallClock,
  isWallWeekend,
  realignToParent,
  toVenueWallClock,
} from '../utils/repeat-wallclock';

/**
 * Validation helper for creating availabilities.
 * @param start - ISO string
 * @param end - ISO string
 * @param repeatEnd - ISO string or null
 * @returns string error message or null if valid
 */
function validateAvailability(
  // {
  start: string,
  end: string,
  repeatEnd?: string | null,
  // }
  // : {
  //   start: string;
  //   end: string;
  //   repeatEnd?: string | null;
  // }
): string | null {
  if (!start || !end) return 'Start and end are required';

  const startDate = new Date(start);
  const endDate = new Date(end);
  const repeatEndDate = repeatEnd ? new Date(repeatEnd) : null;
  const now = new Date();

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()))
    return 'Invalid date format';
  if (startDate < now || endDate < now)
    return 'Cannot create availability in the past';
  if (startDate > endDate) return 'Start date must be before end date';
  if (repeatEndDate && repeatEndDate < endDate)
    return 'Repeat end date must be after or equal to end date';

  return null;
}

/** One generated occurrence, with times in the database's text form. */
export interface RepeatOccurrence {
  start: string;
  end: string;
  parent_id: string;
}

const formatForDB = (date: Date): string =>
  date.toISOString().replace('T', ' ').replace('.000Z', '+00');

/**
 * The next day a repeat lands on after `wall`, on the venue's calendar, or
 * null for a repeat option that does not step.
 */
function nextRepeatDay(wall: Date, repeat: RepeatOptions): Date | null {
  switch (repeat) {
    case RepeatOptions.Daily:
      return addWallDays(wall, 1);
    case RepeatOptions.Weekly:
      return addWallDays(wall, 7);
    case RepeatOptions.Fortnightly:
      return addWallDays(wall, 14);
    case RepeatOptions.Monthly:
      return addWallMonths(wall, 1);
    case RepeatOptions.Weekday: {
      let next = addWallDays(wall, 1);
      while (isWallWeekend(next)) next = addWallDays(next, 1);
      return next;
    }
    case RepeatOptions.Weekend: {
      let next = addWallDays(wall, 1);
      while (!isWallWeekend(next)) next = addWallDays(next, 1);
      return next;
    }
    default:
      return null;
  }
}

/**
 * The venue's timezone for a company, for stepping repeats on its calendar.
 * Falls back to the default zone only when there is no company to ask.
 */
async function venueTimeZone(companyId: string | undefined): Promise<string> {
  if (!companyId) return DEFAULT_TIMEZONE;
  const { timezone } = await getCompanySettings(companyId);
  return timezone || DEFAULT_TIMEZONE;
}

/**
 * Generates the repeats of an availability window (not the window itself).
 *
 * Steps in days, weeks or months on the venue's calendar, so every
 * occurrence keeps the parent's wall-clock start and end across a
 * daylight-saving change, and Weekday/Weekend read the venue's day of the
 * week rather than UTC's (06:00 on a Sydney Monday is Sunday in UTC).
 *
 * @param parentId - id written into each occurrence's parent_id
 * @param start - ISO string, the parent's start
 * @param end - ISO string, the parent's end
 * @param repeat - RepeatOptions
 * @param repeatEnd - ISO string; no occurrence starts after it. Without it
 *   nothing is generated.
 * @param timeZone - the venue's IANA timezone
 * @returns Array of occurrences with start, end, parent_id
 */
export function generateRepeats(
  parentId: string,
  start: string,
  end: string,
  repeat: RepeatOptions,
  repeatEnd: string | undefined,
  timeZone: string,
): RepeatOccurrence[] {
  const occurrences: RepeatOccurrence[] = [];
  if (!repeat || repeat === RepeatOptions.None || !repeatEnd) {
    return occurrences;
  }

  const repeatEndDate = new Date(repeatEnd);
  const startWall = toVenueWallClock(new Date(start), timeZone);
  const spanMs =
    toVenueWallClock(new Date(end), timeZone).getTime() - startWall.getTime();

  let wall: Date | null = nextRepeatDay(startWall, repeat);
  while (wall) {
    const occurrenceStart = fromVenueWallClock(wall, timeZone);
    if (occurrenceStart > repeatEndDate) break;
    const occurrenceEnd = fromVenueWallClock(
      new Date(wall.getTime() + spanMs),
      timeZone,
    );
    occurrences.push({
      start: formatForDB(occurrenceStart),
      end: formatForDB(occurrenceEnd),
      parent_id: parentId,
    });
    wall = nextRepeatDay(wall, repeat);
  }

  return occurrences;
}

/**
 * Where a Weekday or Weekend series starts: the window itself if it already
 * falls on such a day on the venue's clock, otherwise the next day that does,
 * at the same wall-clock times. Other repeat options start where they are.
 */
function firstRepeatDay(
  start: string,
  end: string,
  repeat: RepeatOptions,
  timeZone: string,
): { start: Date; end: Date } {
  const unchanged = { start: new Date(start), end: new Date(end) };
  if (repeat !== RepeatOptions.Weekday && repeat !== RepeatOptions.Weekend) {
    return unchanged;
  }
  const wantsWeekday = repeat === RepeatOptions.Weekday;

  const startWall = toVenueWallClock(new Date(start), timeZone);
  const spanMs =
    toVenueWallClock(new Date(end), timeZone).getTime() - startWall.getTime();

  let wall = startWall;
  while (isWallWeekend(wall) === wantsWeekday) wall = addWallDays(wall, 1);
  if (wall.getTime() === startWall.getTime()) return unchanged;

  return {
    start: fromVenueWallClock(wall, timeZone),
    end: fromVenueWallClock(new Date(wall.getTime() + spanMs), timeZone),
  };
}

/**
 * Check if a date is in the past or today
 * @param date - string | Date
 * @returns boolean - true if date is in the past or today
 */
function isPast(date: string | Date) {
  const dateToCheck = new Date(date);
  const today = new Date();
  today.setUTCHours(23, 59, 0, 0);
  return dateToCheck <= today;
}

/**
 * Availability Service
 */
export class AvailabilityService {
  /**
   * Get availabilities for all employees in a company for a given month
   * @param company_id - string
   * @param month - number
   * @param year - number
   * @returns Record<string, Array<{ start: string; end: string }>>
   */
  static async getAvailabilitiesForMonth(
    company_id: string,
    month: number,
    year: number,
  ): Promise<Record<string, Array<{ start: string; end: string }>>> {
    const startDate = new Date(year, month - 1, 1).toISOString();
    const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();

    const employees = await getEmployeesByCompany(company_id as string);

    if (!employees || employees.length === 0) {
      return {};
    }

    const employeeIds = employees.map((e) => e.id);

    const availabilities = await getAvailabilitiesByEmployeesAndDateRange(
      employeeIds,
      startDate,
      endDate,
    );

    const result: Record<string, Array<{ start: string; end: string }>> = {};

    (availabilities || []).forEach((avail) => {
      if (!result[avail.employee_id]) {
        result[avail.employee_id] = [];
      }
      result[avail.employee_id].push({
        start: avail.start,
        end: avail.end,
      });
    });

    return result;
  }

  /**
   * Get employee roles for a given company
   * @param company_id - string
   * @returns Record<string, string> - mapping of employee_id to role
   */
  static async getEmployeeRoles(
    company_id: string,
  ): Promise<Record<string, string>> {
    const employees = await getEmployeesByCompany(company_id);

    if (!employees || employees.length === 0) {
      return {};
    }

    const roles: Record<string, string> = {};
    for (const emp of employees) {
      roles[emp.id] = emp.role;
    }

    return roles;
  }

  /**
   * Get availabilities for all employees in a company for a given month
   * @param company_id - string
   * @param month - number
   * @param year - number
   * @returns Record<string, Array<{ start: string; end: string }>>
   */
  static async getAvailabilities(
    company_id: string,
    month: number,
    year: number,
  ): Promise<Record<string, Array<{ start: string; end: string }>>> {
    const firstOfMonth = new Date(year, month - 1, 1);
    const lastOfMonth = new Date(year, month, 0, 23, 59, 59);

    const startDate = new Date(firstOfMonth);
    startDate.setDate(startDate.getDate() - 7);
    const endDate = new Date(lastOfMonth);
    endDate.setDate(endDate.getDate() + 7);

    const startISOString = startDate.toISOString();
    const endISOString = endDate.toISOString();
    const employees = await getEmployeesByCompany(company_id as string);

    if (!employees || employees.length === 0) {
      return {};
    }

    const employeeIds = employees.map((e) => e.id);

    const availabilities = await getAvailabilities(
      employeeIds,
      startISOString,
      endISOString,
    );

    const result: Record<string, Array<{ start: string; end: string }>> = {};

    (availabilities || []).forEach((avail) => {
      if (!result[avail.employee_id]) {
        result[avail.employee_id] = [];
      }
      result[avail.employee_id].push(avail);
    });

    return result;
  }

  static async getAvailabilitiesByEmployee(id: string) {
    return await getAvailabilitiesByEmployee(id);
  }

  /**
   * Create availability for an employee
   * @param availability - AvailabilityEntry
   * @returns Array<AvailabilityEntry>
   */
  static async createAvailability(availability: AvailabilityEntry) {
    const error = validateAvailability(
      availability.start,
      availability.end,
      availability.repeat_end,
    );

    if (error) throw new Error(error);

    const startDate = new Date(availability.start);
    const endDate = new Date(availability.end);

    // Calculate the number of days the availability spans
    const availabilityDurationInDays =
      (endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24);

    // Determine which repeat option is selected and compare it with the availability duration
    if (
      availability.repeat === RepeatOptions.Daily &&
      availabilityDurationInDays >= 1
    ) {
      throw new Error(
        'You cannot create a daily repeat availability for more than one day.',
      );
    }

    if (
      availability.repeat === RepeatOptions.Weekly &&
      availabilityDurationInDays >= 7
    ) {
      throw new Error(
        'You cannot create a weekly repeat availability for more than 7 days.',
      );
    }

    if (
      availability.repeat === RepeatOptions.Fortnightly &&
      availabilityDurationInDays >= 14
    ) {
      throw new Error(
        'You cannot create a fortnightly repeat availability for more than 14 days.',
      );
    }

    if (
      availability.repeat === RepeatOptions.Monthly &&
      availabilityDurationInDays >= 30
    ) {
      throw new Error(
        'You cannot create a monthly repeat availability for more than 30 days.',
      );
    }

    if (
      (availability.repeat === RepeatOptions.Weekday ||
        availability.repeat === RepeatOptions.Weekend) &&
      availabilityDurationInDays >= 1
    ) {
      throw new Error(
        'You cannot create a weekday/weekend repeat availability for multiday selections.',
      );
    }

    // Check for overlaps
    const existing = await getAvailabilitiesByEmployee(
      availability.employee_id,
    );

    // Helper function to check overlap between two time ranges
    const hasOverlap = (start: string, end: string) =>
      existing.some(({ start: existingStart, end: existingEnd }) => {
        const existingStartDate = new Date(existingStart);
        const existingEndDate = new Date(existingEnd);
        return (
          new Date(start) < existingEndDate && new Date(end) > existingStartDate
        );
      });

    // Check for overlap for the parent availability
    if (hasOverlap(availability.start, availability.end)) {
      throw new Error('You already have availability during this time.');
    }

    const timeZone = await venueTimeZone(availability.company_id);

    // Generate repeating occurrences and check for overlaps with existing availabilities
    const occurrences = availability.repeat
      ? generateRepeats(
          availability.employee_id,
          availability.start,
          availability.end,
          availability.repeat,
          availability.repeat_end,
          timeZone,
        )
      : [];

    // Check for overlap with any generated occurrences (children)
    for (const occ of occurrences) {
      if (hasOverlap(occ.start, occ.end)) {
        throw new Error(
          'The repeated availability conflicts with an existing availability.',
        );
      }
    }

    // A Weekday or Weekend series starts on the first such day on the
    // venue's clock, not UTC's.
    const { start: adjustedStart, end: adjustedEnd } = firstRepeatDay(
      availability.start,
      availability.end,
      availability.repeat,
      timeZone,
    );

    const parentPayload = {
      employee_id: availability.employee_id,
      start: adjustedStart.toISOString(),
      end: adjustedEnd.toISOString(),
      repeat: availability.repeat,
      repeat_end: availability.repeat_end || undefined,
      company_id: availability.company_id,
      parent_id: undefined,
      full_day: availability.full_day,
    };

    const parent = await createAvailability(parentPayload);

    const allSaved: AvailabilityEntry[] = [parent];

    if (availability.repeat && availability.repeat !== RepeatOptions.None) {
      const occurrences = generateRepeats(
        parent.id,
        adjustedStart.toISOString(),
        adjustedEnd.toISOString(),
        availability.repeat,
        availability.repeat_end,
        timeZone,
      );

      for (const occ of occurrences) {
        const savedOcc = await createAvailability({
          employee_id: availability.employee_id,
          start: occ.start,
          end: occ.end,
          repeat: availability.repeat,
          repeat_end: availability.repeat_end || undefined,
          parent_id: parent.id,
          company_id: availability.company_id,
          full_day: availability.full_day,
        });
        allSaved.push(savedOcc);
      }
    }

    return allSaved;
  }

  /**
   * Delete availability by ID
   * @param id - availability ID
   * @param deleteAll - whether to delete all in series
   * @returns object with details of deletion and reassignment
   */
  static async deleteAvailability(id: string, deleteAll: boolean) {
    // Check id exists just in case.
    if (!id) throw new Error('Availability ID is required');

    const series = await getAvailabilitySeries(id);
    const isAnyPast = series.some((a) => isPast(a.start));
    if (isAnyPast) {
      throw new Error(
        'Cannot delete availability that has already started or is in the past',
      );
    }
    // Deleting a single/child entry
    if (series.length === 1) {
      return await deleteAvailabilities([id]);
    }

    // Deleting all repeats in the series
    if (deleteAll) {
      const idsToDelete = series.map((a) => a.id);
      return await deleteAvailabilities(idsToDelete);
    } else {
      // Find the 1st child, remove its parent id
      const sortedSeries = series.sort(
        (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
      );

      const parent = sortedSeries.find((a) => !a.parent_id);

      if (!parent?.id) {
        throw new Error('Parent availability not found');
      }

      const children = sortedSeries.filter((a) => a.parent_id === id);
      const newParentTemp = children[0];
      const newParent = await updateAvailability({
        ...newParentTemp,
        parent_id: null,
      });

      // Change all subsequent children's parent id to the new parent
      const remainingChildren = children.slice(1);

      for (const child of remainingChildren) {
        await updateAvailability({
          ...child,
          parent_id: newParent.id,
        });
      }
      // Delete the original parent
      const deletedParent = await deleteAvailabilities([parent.id]);

      return {
        deletedParent: deletedParent.map((d: { id: string }) => d.id),
        newParent: newParent.id,
        reassignedChildren: remainingChildren.map((c) => c.id),
      };
    }
  }

  /**
   * Update availability entry
   * @param availability - AvailabilityEntry
   * @returns Array<AvailabilityEntry>
   */
  static async updateAvailability(availability: AvailabilityEntry) {
    if (!availability.id) throw new Error('Availability ID is required');

    const error = validateAvailability(
      availability.start,
      availability.end,
      availability.repeat_end,
    );
    if (error) throw new Error(error);

    // Determine the parent ID
    const parent_id = availability.parent_id
      ? availability.parent_id
      : availability.id;

    const series = await getAvailabilitySeries(parent_id);
    if (series.length === 0) {
      throw new Error('No availabilities found for this series.');
    }

    const parent = series.find((a) => a.id === parent_id)!;

    const existing = await getAvailabilitiesByEmployee(
      availability.employee_id,
    );
    const startDate = new Date(availability.start);
    const endDate = new Date(availability.end);

    const seriesIds = series.map((a) => a.id);

    const hasOverlap = (start: string, end: string) =>
      existing.some(({ start: existingStart, end: existingEnd, id }) => {
        if (seriesIds.includes(id)) return false;

        const existingStartDate = new Date(existingStart);
        const existingEndDate = new Date(existingEnd);
        return (
          new Date(start) < existingEndDate && new Date(end) > existingStartDate
        );
      });

    if (hasOverlap(availability.start, availability.end)) {
      throw new Error('You already have availability during this time.');
    }

    const timeZone = await venueTimeZone(
      availability.company_id ?? parent.company_id,
    );

    const occurrences = availability.repeat
      ? generateRepeats(
          availability.employee_id,
          availability.start,
          availability.end,
          availability.repeat,
          availability.repeat_end,
          timeZone,
        )
      : [];

    for (const occ of occurrences) {
      if (hasOverlap(occ.start, occ.end)) {
        throw new Error(
          'The repeated availability conflicts with an existing availability.',
        );
      }
    }

    const timesChanged =
      startDate.getTime() !== new Date(parent.start).getTime() ||
      endDate.getTime() !== new Date(parent.end).getTime();

    const repeatChanged = availability.repeat !== parent.repeat;
    const repeatEndChanged = availability.repeat_end !== parent.repeat_end;

    // user changed both repeat end and start/end times
    if (timesChanged && repeatEndChanged) {
      const adjustedRepeatEnd = await this.adjustRepeatEnd(
        parent,
        availability,
        series,
        timeZone,
      );

      const updatedSeries = await this.updateRepeatsPreservingOffsets(
        availability,
        adjustedRepeatEnd,
      );

      return updatedSeries;
    }

    // the repeat option changed: delete existing and rebuild all repeats
    if (repeatChanged) {
      return await this.rebuildRepeats(parent, availability, series, timeZone);
    }

    if (timesChanged) {
      return await this.updateRepeatsPreservingOffsets(availability, series);
    }

    // only repeat end changed: add or delete availabilities
    if (repeatEndChanged) {
      return await this.adjustRepeatEnd(parent, availability, series, timeZone);
    }
    return series;
  }

  /**
   * Update repeats preserving time offsets
   * @param availability - AvailabilityEntry
   * @param series - AvailabilityEntry[]
   * @returns Array<AvailabilityEntry>
   */
  private static async updateRepeatsPreservingOffsets(
    availability: AvailabilityEntry,
    series: AvailabilityEntry[],
  ) {
    const parentStart = new Date(series[0].start);
    const parentEnd = new Date(series[0].end);

    const startDelta =
      new Date(availability.start).getTime() - parentStart.getTime();
    const endDelta = new Date(availability.end).getTime() - parentEnd.getTime();

    const updates = series
      .filter((a) => !isPast(a.start))
      .map((a) => {
        const currentStart = new Date(a.start);
        const currentEnd = new Date(a.end);

        const updated = {
          ...a,
          start: new Date(currentStart.getTime() + startDelta).toISOString(),
          end: new Date(currentEnd.getTime() + endDelta).toISOString(),
          full_day: availability.full_day ?? a.full_day,
          repeat: availability.repeat ?? a.repeat,
          repeat_end: availability.repeat_end ?? a.repeat_end,
        };
        return updateAvailability(updated);
      });

    const result = await Promise.all(updates);

    return result;
  }

  /**
   * Rebuild repeats when repeat pattern changes
   * @param parent - AvailabilityEntry
   * @param newData - AvailabilityEntry
   * @param series - AvailabilityEntry[]
   * @param timeZone - the venue's IANA timezone
   * @returns Array<AvailabilityEntry>
   */
  private static async rebuildRepeats(
    parent: AvailabilityEntry,
    newData: AvailabilityEntry,
    series: AvailabilityEntry[],
    timeZone: string,
  ) {
    const parent_id = parent.id;
    const now = new Date();

    // Bulk delete children only
    const childrenIds = series
      .filter((a) => a.id !== parent_id)
      .map((a) => a.id);
    if (childrenIds.length) await deleteAvailabilities(childrenIds);

    // Update parent with new pattern
    const updatedParent =
      new Date(parent.start) > now
        ? await updateAvailability({ ...parent, ...newData })
        : parent;

    // Generate new children
    const occurrences = generateRepeats(
      updatedParent.id,
      updatedParent.start,
      updatedParent.end,
      updatedParent.repeat,
      updatedParent.repeat_end,
      timeZone,
    );

    const newChildren = await Promise.all(
      occurrences
        .filter((occ) => new Date(occ.start) > now)
        .map((occ) =>
          createAvailability({
            employee_id: updatedParent.employee_id,
            start: occ.start,
            end: occ.end,
            repeat: updatedParent.repeat,
            repeat_end: updatedParent.repeat_end,
            parent_id: updatedParent.id,
            company_id: updatedParent.company_id,
            full_day: updatedParent.full_day,
          }),
        ),
    );

    return [
      updatedParent,
      ...series.filter((a) => new Date(a.start) <= now),
      ...newChildren,
    ];
  }

  /**
   * Adjust repeat end date
   * @param parent - AvailabilityEntry
   * @param newData - AvailabilityEntry
   * @param series - AvailabilityEntry[]
   * @param timeZone - the venue's IANA timezone
   * @returns Array<AvailabilityEntry>
   */
  private static async adjustRepeatEnd(
    parent: AvailabilityEntry,
    newData: AvailabilityEntry,
    series: AvailabilityEntry[],
    timeZone: string,
  ) {
    const oldEnd = parent.repeat_end ? new Date(parent.repeat_end) : null;
    const newEnd = newData.repeat_end ? new Date(newData.repeat_end) : null;

    // Update the parent repeat_end
    const updatedParent = await updateAvailability({
      ...parent,
      repeat_end: newData.repeat_end,
    });

    // If new end is later → add new children
    if (newEnd && (!oldEnd || newEnd > oldEnd)) {
      const occurrences = generateRepeats(
        updatedParent.id,
        updatedParent.start,
        updatedParent.end,
        updatedParent.repeat,
        updatedParent.repeat_end,
        timeZone,
      );

      // Compare on the parent's wall clock: a child stored before repeats
      // were stepped in local days sits an hour off after a daylight-saving
      // change, and must still count as the occurrence it stands for.
      const parentStart = new Date(parent.start);
      const existingStarts = new Set(
        series.map((s) =>
          realignToParent(
            { start: new Date(s.start), end: new Date(s.end) },
            s.id === parent.id ? null : parentStart,
            timeZone,
          ).start.toISOString(),
        ),
      );
      const newOccurrences = occurrences.filter(
        (o) => !existingStarts.has(new Date(o.start).toISOString()),
      );

      const newChildren = await Promise.all(
        newOccurrences.map((occ) =>
          createAvailability({
            employee_id: updatedParent.employee_id,
            start: occ.start,
            end: occ.end,
            repeat: updatedParent.repeat,
            repeat_end: updatedParent.repeat_end,
            parent_id: updatedParent.id,
            company_id: updatedParent.company_id,
            full_day: updatedParent.full_day,
          }),
        ),
      );

      return [...series, ...newChildren];
    }

    // If new end is earlier, delete children beyond new end
    if (oldEnd && newEnd && newEnd < oldEnd) {
      // Only delete future entries beyond newEnd
      const toDelete = series.filter(
        (a) =>
          new Date(a.start) > newEnd &&
          a.id !== updatedParent.id &&
          !isPast(a.start),
      );
      if (toDelete.length)
        await deleteAvailabilities(toDelete.map((a) => a.id));

      return series.filter(
        (a) => new Date(a.start) <= newEnd || isPast(a.start),
      );
    }

    return series;
  }
}
