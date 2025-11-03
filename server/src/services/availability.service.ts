import {
  getEmployeesByCompany,
  getAvailabilitiesByEmployeesAndDateRange,
  createAvailability,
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

  return null; // valid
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
      result[avail.employee_id].push(avail);
    });
    // console.log('in service, got db result', availabilities);

    return result;
  }
  /**
   * Create a new availability
   */
  static async createAvailability(availability: AvailabilityEntry) {
    // Validate input
    // console.log('🧩 Service → Received availability:', availability);

    const error = validateAvailability({
      start: availability.start,
      end: availability.end,
      repeatEnd: availability.repeatEnd || undefined,
    });

    if (error) throw new Error(error);

    const dbPayload = {
      employee_id: availability.employee_id,
      start: availability.start,
      end: availability.end,
      repeat: availability.repeat,
      repeat_end: availability.repeatEnd || undefined,
      parent_id: availability.parent_id || undefined,
      company_id: availability.company_id,
    };
    // console.log('💾 Service → Sending to DB:', dbPayload);

    const created = await createAvailability(dbPayload);
    // console.log('✅ Service → Created availability from DB:', created);

    return created;
  }
}
