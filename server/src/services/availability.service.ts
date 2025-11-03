import {
  getEmployeesByCompany,
  getAvailabilitiesByEmployeesAndDateRange,
} from '../data-access/availability.repository';
import { Role } from '../../../shared/types';

interface Employee {
  id: string;
  role: Role;
  first_name: string;
  last_name: string;
}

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
    const employees = await getEmployeesByCompany(company_id as string);

    if (!employees || employees.length === 0) {
      return {};
    }

    const employeeIds = employees.map((e) => e.id);

    // Fetch availabilities for all employees in the month
    const availabilities = await getAvailabilitiesByEmployeesAndDateRange(
      employeeIds,
      startDate,
      endDate,
    );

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
}
