import { addDays, addWeeks, addMonths } from 'date-fns';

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
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../shared/types/availability.types';

/**
 * Validation helper for creating availabilities
 */
const validateAvailability = ({
  start,
  end,
  repeatEnd,
}: {
  start: string;
  end: string;
  repeatEnd?: string | null;
}): string | null => {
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
};

const generateRepeats = (
  parentId: string,
  start: string,
  end: string,
  repeat: RepeatOptions,
  repeatEnd?: string,
): { start: string; end: string; parent_id: string }[] => {
  const occurrences: { start: string; end: string; parent_id: string }[] = [];

  let currentStart = new Date(start);
  let currentEnd = new Date(end);
  const repeatEndDate = repeatEnd ? new Date(repeatEnd) : null;

  const formatForDB = (date: Date) =>
    date.toISOString().replace('T', ' ').replace('.000Z', '+00');

  do {
    if (currentStart.toISOString() !== new Date(start).toISOString()) {
      occurrences.push({
        start: formatForDB(currentStart),
        end: formatForDB(currentEnd),
        parent_id: parentId,
      });
    }

    if (!repeat || repeat === RepeatOptions.None) break;

    switch (repeat) {
      case RepeatOptions.Daily:
        currentStart = addDays(currentStart, 1);
        currentEnd = addDays(currentEnd, 1);
        break;
      case RepeatOptions.Weekly:
        currentStart = addWeeks(currentStart, 1);
        currentEnd = addWeeks(currentEnd, 1);
        break;
      case RepeatOptions.Fortnightly:
        currentStart = addWeeks(currentStart, 2);
        currentEnd = addWeeks(currentEnd, 2);
        break;
      case RepeatOptions.Monthly:
        currentStart = addMonths(currentStart, 1);
        currentEnd = addMonths(currentEnd, 1);
        break;
      case RepeatOptions.Weekday:
        currentStart = addDays(currentStart, 1);
        currentEnd = addDays(currentEnd, 1);
        while (currentStart.getDay() === 0 || currentStart.getDay() === 6) {
          currentStart = addDays(currentStart, 1);
          currentEnd = addDays(currentEnd, 1);
        }
        break;

      case RepeatOptions.Weekend:
        currentStart = addDays(currentStart, 1);
        currentEnd = addDays(currentEnd, 1);
        while (currentStart.getDay() >= 1 && currentStart.getDay() <= 5) {
          currentStart = addDays(currentStart, 1);
          currentEnd = addDays(currentEnd, 1);
        }
        break;
    }
  } while (repeatEndDate && currentStart <= repeatEndDate);

  return occurrences;
};

export class AvailabilityService {
  /**
   * Get all employee availabilities for a specific month and company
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
   * Get employee roles for all employees in a company
   * Returns a mapping of employee_id to role string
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

  /**
   * Create a new availability
   */
  static async createAvailability(availability: AvailabilityEntry) {
    const error = validateAvailability({
      start: availability.start,
      end: availability.end,
      repeatEnd: availability.repeat_end || undefined,
    });

    if (error) throw new Error(error);
    const existing = await getAvailabilitiesByEmployee(
      availability.employee_id,
    );

    const startDate = new Date(availability.start);
    const endDate = new Date(availability.end);

    const hasOverlap = existing.some((a) => {
      const existingStart = new Date(a.start);
      const existingEnd = new Date(a.end);
      return startDate < existingEnd && endDate > existingStart;
    });
    if (hasOverlap) {
      throw new Error('You already have availability during this time.');
    }

    const parentPayload = {
      employee_id: availability.employee_id,
      start: availability.start,
      end: availability.end,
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
        availability.start,
        availability.end,
        availability.repeat,
        availability.repeat_end,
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

  static async deleteAvailability(id: string, deleteAll: boolean) {
    // Check id exists just in case.
    if (!id) throw new Error('Availability ID is required');

    const series = await getAvailabilitySeries(id);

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

      const newParent = await updateAvailability({
        ...children[0],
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
        deletedParent: deletedParent.map((d: { id: any }) => d.id),
        newParent: newParent.id,
        reassignedChildren: remainingChildren.map((c) => c.id),
      };
    }
  }

  static async updateAvailability(availability: AvailabilityEntry) {
    if (!availability.id) throw new Error('Availability ID is required');

    const error = validateAvailability({
      start: availability.start,
      end: availability.end,
      repeatEnd: availability.repeat_end,
    });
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

    const hasOverlap = existing.some((a) => {
      if (seriesIds.includes(a.id)) return false;
      const existingStart = new Date(a.start);
      const existingEnd = new Date(a.end);
      return startDate < existingEnd && endDate > existingStart;
    });

    if (hasOverlap) {
      throw new Error('This availability overlaps with another one.');
    }

    const repeatChanged =
      availability.repeat !== parent.repeat ||
      availability.repeat_end !== parent.repeat_end;

    if (repeatChanged) {
      const children = series.filter((a) => a.id !== parent_id);
      await Promise.all(children.map((c) => deleteAvailabilities([c.id])));

      const updatedParent = await updateAvailability({
        ...parent,
        start: availability.start,
        end: availability.end,
        repeat: availability.repeat,
        repeat_end: availability.repeat_end,
        full_day: availability.full_day,
      });

      const occurrences = generateRepeats(
        updatedParent.id,
        updatedParent.start,
        updatedParent.end,
        updatedParent.repeat,
        updatedParent.repeat_end,
      );

      const newChildren: AvailabilityEntry[] = [];
      for (const occ of occurrences) {
        const child = await createAvailability({
          employee_id: updatedParent.employee_id,
          start: occ.start,
          end: occ.end,
          repeat: updatedParent.repeat,
          repeat_end: updatedParent.repeat_end,
          parent_id: updatedParent.id,
          company_id: updatedParent.company_id,
          full_day: updatedParent.full_day,
        });
        newChildren.push(child);
      }

      return [updatedParent, ...newChildren];
    } else {
      const updatedSeries = await Promise.all(
        series.map((a) => {
          const originalStartDate = a.start.split('T')[0];
          const originalEndDate = a.end.split('T')[0];

          const newStartTime = availability.start.split('T')[1];
          const newEndTime = availability.end.split('T')[1];

          return updateAvailability({
            ...a,
            start: `${originalStartDate}T${newStartTime}`,
            end: `${originalEndDate}T${newEndTime}`,
            full_day: availability.full_day,
          });
        }),
      );

      return updatedSeries;
    }
  }
}
