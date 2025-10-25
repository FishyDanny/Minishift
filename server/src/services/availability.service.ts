import { supabase } from '../utils/database';

export class AvailabilityService {
  /**
   * Get all employee availabilities for a specific month and company
   */
  static async getAvailabilitiesForMonth(
    company_id: string,
    month: number,
    year: number,
  ): Promise<Record<string, Array<{ start: string; end: string }>>> {
    // Calculate start and end dates for the month
    const startDate = new Date(year, month - 1, 1).toISOString();
    const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();

    // First, get all employees in the company
    const { data: employees, error: empError } = await supabase
      .from('profiles')
      .select('id')
      .eq('company_id', company_id);

    if (empError) {
      throw new Error(`Failed to fetch employees: ${empError.message}`);
    }

    if (!employees || employees.length === 0) {
      return {};
    }

    const employeeIds = employees.map((e) => e.id);

    // Fetch availabilities for all employees in the month
    // NOTE: You'll need to create an 'availabilities' table if you don't have one
    const { data: availabilities, error: availError } = await supabase
      .from('availabilities')
      .select('employee_id, start, end')
      .in('employee_id', employeeIds)
      .gte('start', startDate)
      .lte('start', endDate);

    if (availError) {
      throw new Error(`Failed to fetch availabilities: ${availError.message}`);
    }

    // Group by employee_id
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
}
