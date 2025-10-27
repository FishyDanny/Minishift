import { supabase } from '../utils/database';
import { Shift } from '../models/shift.model';
import {
  getShiftById,
  createShift,
  assignShift,
} from '../data-access/shift.repository';
import {
  ShiftSubset,
  ShiftAssignment,
} from '../../../shared/types/shift.types';

export class ShiftService {
  static async getShiftsByEmployee(employeeId: string): Promise<Shift[]> {
    const { data, error } = await supabase
      .from('shifts')
      .select('*')
      .eq('employee_id', employeeId)
      .eq('status', 'scheduled')
      .order('time_start', { ascending: true });

    if (error) {
      throw new Error(
        `Error fetching shifts for employee ${employeeId}: ${error.message}`,
      );
    }
    return data || [];
  }

  static async getShiftById(shiftId: number) {
    return await getShiftById(shiftId as number);
  }

  static async createShift(
    shiftStart: Date,
    shiftEnd: Date,
    role: Enumerator,
    roster: number,
    userId: string,
    companyId: string,
  ) {
    return await createShift(
      shiftStart as Date,
      shiftEnd as Date,
      role as Enumerator,
      roster as number,
      userId as string,
      companyId as string,
    );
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
    // Get user's company id
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', employeeId)
      .single();

    if (userError || !userData) {
      throw new Error('Failed to fetch user company information');
    }

    const { data, error } = await supabase
      .from('shifts')
      .select(
        `
      *,
      employee:profiles!shifts_employee_id_fkey (
        first_name,
        last_name
      )
    `,
      )
      .eq('company_id', userData.company_id)
      .order('time_start', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch department shifts: ${error.message}`);
    }

    return data || [];
  }

  static async getShiftsByEmployeeFirstName(
    employeeId: string,
    searchName: string,
  ): Promise<Shift[]> {
    // First get the user's company_id
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', employeeId)
      .single();
    if (userError || !userData) {
      throw new Error('Failed to fetch user company information');
    }

    // Search for employees by first name in the same company
    const { data: employees, error: employeeError } = await supabase
      .from('profiles')
      .select('id')
      .eq('company_id', userData.company_id)
      .ilike('first_name', `%${searchName}%`);

    if (employeeError) {
      throw new Error(`Failed to search employees: ${employeeError.message}`);
    }

    if (!employees || employees.length === 0) {
      return [];
    }

    const employeeIds = employees.map((emp) => emp.id);

    // Get shifts for matching employees
    const { data, error } = await supabase
      .from('shifts')
      .select(
        `
    *,
    employee:profiles!shifts_employee_id_fkey (
      first_name,
      last_name
    )
  `,
      )
      .in('employee_id', employeeIds)
      .order('time_start', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch shifts: ${error.message}`);
    }

    return data || [];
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
    const startISO = startDate.toISOString(); // Unsure why but ISO helps here and doesn't break things
    const endISO = endDate.toISOString();

    const { data, error } = await supabase
      .from('shifts')
      .select('id, time_start, time_end, location, role_tag, status')
      .eq('company_id', company_id)
      .is('employee_id', null) // Only unassigned shifts
      .gte('time_start', startISO)
      .lte('time_start', endISO)
      .order('time_start', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch unassigned shifts: ${error.message}`);
    }

    // Return shifts without converting dates (keep as ISO strings)
    return (data || []).map((shift) => ({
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
        const { error } = await supabase
          .from('shifts')
          .update({ employee_id: assignment.employee_id })
          .eq('id', assignment.shift_id);

        if (error) {
          console.error(
            `Failed to assign shift ${assignment.shift_id}:`,
            error,
          );
          throw error;
        }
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
      // Step 1: Get ALL assigned shifts for the company
      const { data: allAssignedShifts, error } = await supabase
        .from('shifts')
        .select('id, employee_id, time_start, time_end')
        .eq('company_id', company_id)
        .not('employee_id', 'is', null); // Only assigned shifts

      if (error) {
        console.error('Supabase error fetching shifts:', error);
        return [];
      }

      // Step 2: Check if we got any data at all
      if (!allAssignedShifts || allAssignedShifts.length === 0) {
        // This is expected on first run
        return [];
      }

      // Step 3: Filter to relevant date range
      const startDate = new Date(year, month - 1, 0, 0, 0, 0); // Last day of previous month
      const endDate = new Date(year, month, 1, 23, 59, 59); // First day of next month (end of day)

      const relevantShifts = allAssignedShifts.filter((shift) => {
        const shiftDate = new Date(shift.time_start);
        return shiftDate >= startDate && shiftDate <= endDate;
      });

      // Step 4: Transform to expected format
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
