import {
  getEmployeesByCompany,
  getAvailabilitiesByEmployeesAndDateRange,
  createAvailability,
} from '../data-access/availability.repository';
import { AvailabilityEntry } from '../../../shared/types/availability.types';

/**
 * Validation helper for creating availabilities
 */
const validateAvailability = ({
  startDate,
  endDate,
  startTime,
  endTime,
  fullDay,
  repeatEnd,
}: {
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  fullDay: boolean;
  repeatEnd?: Date | null;
}): string | null => {
  const now = new Date();

  if (!startDate || !endDate) return 'Start date and end date are required';
  if (startDate < now || endDate < now)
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
   * Create a new availability
   */
  static async createAvailability(
    availability: Partial<AvailabilityEntry> & {
      start: string;
      end: string;
      employee_id: string;
      full_day?: boolean;
    },
  ) {
    const startDate = new Date(availability.start);
    const endDate = new Date(availability.end);
    const repeatEnd = availability.repeatEnd
      ? new Date(availability.repeatEnd)
      : null;

    const startTime = startDate.toTimeString().slice(0, 5);
    const endTime = endDate.toTimeString().slice(0, 5);

    const error = validateAvailability({
      startDate,
      endDate,
      startTime,
      endTime,
      fullDay: availability.full_day ?? false,
      repeatEnd,
    });

    if (error) throw new Error(error);

    const dbPayload = {
      employee_id: availability.employee_id,
      start: availability.start,
      end: availability.end,
      repeat: availability.repeat,
      repeatEnd: availability.repeatEnd,
      parent_id: availability.parent_id,
    };

    return await createAvailability(dbPayload);
  }
}
