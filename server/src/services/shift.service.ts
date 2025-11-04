import { Shift } from '../models/shift.model';
import {
  getShiftById,
  createShift,
  assignShift,
  getShiftsByEmployee,
  getUserCompanyId,
  getShiftsByCompany,
  searchEmployeesByFirstName,
  getShiftsByEmployeeIds,
  getUnassignedShiftsByCompanyAndDateRange,
  updateShiftEmployee,
  getAssignedShiftsByCompany,
  createShiftNoRoster,
  patchRosterToShifts,
} from '../data-access/shift.repository';
import { ShiftAssignment } from '../../../shared/types/shift.types';

export class ShiftService {
  static async getShiftsByEmployee(employeeId: string): Promise<Shift[]> {
    return await getShiftsByEmployee(employeeId);
  }

  static async getShiftById(shiftId: number) {
    return await getShiftById(shiftId);
  }

  static async createShift(
    shiftStart: Date,
    shiftEnd: Date,
    role: Enumerator,
    roster: number,
    userId: string,
    companyId: string,
  ) {
    const start = new Date(shiftStart);
    const end = new Date(shiftEnd);
    let isOvernight = false;
    // If it's an overnight shift change the date.
    if (start.getHours() >= 12 && end.getHours() < 12) {
      isOvernight = true;
    }

    return await createShift(
      shiftStart as Date,
      shiftEnd as Date,
      role as Enumerator,
      roster as number,
      userId as string,
      companyId as string,
      isOvernight as boolean,
    );
  }

   static async createShiftNoRoster(
    shiftStart: Date,
    shiftEnd: Date,
    role: Enumerator,
    userId: string,
    companyId: string,
  ) {
    const start = new Date(shiftStart);
    const end = new Date(shiftEnd);
    let isOvernight = false;
    // If it's an overnight shift change the date.
    if (start.getHours() >= 12 && end.getHours() < 12) {
      isOvernight = true;
    }

    return await createShiftNoRoster(
      shiftStart as Date,
      shiftEnd as Date,
      role as Enumerator,
      userId as string,
      companyId as string,
      isOvernight as boolean,
    );
  }

  static async patchRosterToShifts(shiftId: string, rosterId: string) {
    return await patchRosterToShifts(shiftId as string, rosterId as string);
  }
  

  static async assignShift(newShift: Shift, employeeId: string) {
    const overlapping: boolean = await this.checkShiftOverlap(
      newShift,
      employeeId,
    );
    if (overlapping) {
      throw new Error(
        `Employee with id: ${employeeId}, already has a shift assigned at this time.`,
      );
    }
    return await assignShift(newShift, employeeId);
  }

  static async checkShiftOverlap(
    newShift: Shift,
    employeeId: string,
  ): Promise<boolean> {
    const existingShifts: Shift[] = await this.getShiftsByEmployee(employeeId);
    const newStart = new Date(newShift.time_start).getTime();
    const newEnd = new Date(newShift.time_end).getTime();
    return existingShifts.some((s) => {
      const existingStart = new Date(s.time_start).getTime();
      const existingEnd = new Date(s.time_end).getTime();
      return newStart < existingEnd && newEnd > existingStart;
    });
  }

  // !TODO: change this to get shifts by department (SPRINT 2)
  static async getShiftsByDepartment(employeeId: string): Promise<Shift[]> {
    const companyId = await getUserCompanyId(employeeId);
    return await getShiftsByCompany(companyId);
  }

  static async getShiftsByEmployeeFirstName(
    employeeId: string,
    searchName: string,
  ): Promise<Shift[]> {
    const companyId = await getUserCompanyId(employeeId);
    const employees = await searchEmployeesByFirstName(companyId, searchName);

    if (!employees || employees.length === 0) {
      return [];
    }

    const employeeIds = employees.map((emp) => emp.id);
    return await getShiftsByEmployeeIds(employeeIds);
  }

  /**
   * Get all unassigned shifts for a specific month and company
   */
  static async getUnassignedShiftsForMonth(
    company_id: string,
    month: number,
    year: number,
  ) {
    // Calculate start and end dates for the month in ISO format
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    // Convert to ISO strings for Supabase query
    const startISO = startDate.toISOString();
    const endISO = endDate.toISOString();

    const data = await getUnassignedShiftsByCompanyAndDateRange(
      company_id,
      startISO,
      endISO,
    );

    // Return shifts without converting dates (keep as ISO strings)
    return data.map((shift) => ({
      id: shift.id,
      start: shift.time_start,
      end: shift.time_end,
    }));
  }

  /**
   * Bulk assign shifts to employees
   * @param assignments Array of shift and employee ID pairs
   */
  static async bulkAssignShifts(
    assignments: { shift_id: number; employee_id: string }[],
  ): Promise<void> {
    try {
      // Update each shift with its assigned employee
      const updates = assignments.map(async (assignment) => {
        await updateShiftEmployee(assignment.shift_id, assignment.employee_id);
      });

      await Promise.all(updates);
    } catch (error) {
      throw new Error(
        `Failed to bulk assign shifts: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Get existing assigned shifts for scheduling
   * Includes shifts from the current month and adjacent months (for rest period checking)
   */
  static async getExistingShiftsForScheduling(
    company_id: string,
    month: number,
    year: number,
  ): Promise<ShiftAssignment[]> {
    try {
      // Get ALL assigned shifts for the company
      const allAssignedShifts = await getAssignedShiftsByCompany(company_id);

      // Check if we got any data at all
      if (!allAssignedShifts || allAssignedShifts.length === 0) {
        return []; // Expected on first run
      }

      // Filter to relevant date range
      const startDate = new Date(year, month - 1, 0, 0, 0, 0); // Last day of previous month
      const endDate = new Date(year, month, 1, 23, 59, 59); // First day of next month (end of day)

      const relevantShifts = allAssignedShifts.filter((shift) => {
        const shiftDate = new Date(shift.time_start);
        return shiftDate >= startDate && shiftDate <= endDate;
      });

      // Transform to expected format
      return relevantShifts.map((shift) => ({
        id: shift.id,
        employee_id: shift.employee_id,
        start: shift.time_start,
        end: shift.time_end,
      }));
    } catch (error) {
      console.error(
        'Unexpected error in getExistingShiftsForScheduling:',
        error,
      );
      return [];
    }
  }
}
