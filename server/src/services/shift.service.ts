import { supabase } from "../utils/database";
import { Shift } from "../models/shift.model";
import {
  getShiftById,
  createShift,
  assignShift,
} from "../data-access/shift.repository";

export class ShiftService {
  static async getShiftsByEmployee(employeeId: string): Promise<Shift[]> {
    const { data, error } = await supabase
      .from("shifts")
      .select("*")
      .eq("employee_id", employeeId)
      .eq("status", "scheduled")
      .order("time_start", { ascending: true });

    if (error) {
      throw new Error(
        `Error fetching shifts for employee ${employeeId}: ${error.message}`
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
    companyId: string
  ) {
    return await createShift(
      shiftStart as Date,
      shiftEnd as Date,
      role as Enumerator,
      roster as number,
      userId as string,
      companyId as string
    );
  }

  static async assignShift(newShift: Shift, employeeId: string) {
    return await assignShift(newShift, employeeId);
  }
  // !TODO: change this to get shifts by department (SPRINT 2)
  static async getShiftsByDepartment(employeeId: string): Promise<Shift[]> {
    // Get user's company id
    const { data: userData, error: userError } = await supabase
      .from("profiles")
      .select("company_id")
      .eq("id", employeeId)
      .single();

    if (userError || !userData) {
      throw new Error("Failed to fetch user company information");
    }

    const { data, error } = await supabase
      .from("shifts")
      .select(
        `
      *,
      employee:profiles!shifts_employee_id_fkey (
        first_name,
        last_name
      )
    `
      )
      .eq("company_id", userData.company_id)
      .order("time_start", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch department shifts: ${error.message}`);
    }

    return data || [];
  }

  static async getShiftsByEmployeeFirstName(
    employeeId: string,
    searchName: string
  ): Promise<Shift[]> {
    // First get the user's company_id
    const { data: userData, error: userError } = await supabase
      .from("profiles")
      .select("company_id")
      .eq("id", employeeId)
      .single();
    if (userError || !userData) {
      throw new Error("Failed to fetch user company information");
    }

    // Search for employees by first name in the same company
    const { data: employees, error: employeeError } = await supabase
      .from("profiles")
      .select("id")
      .eq("company_id", userData.company_id)
      .ilike("first_name", `%${searchName}%`);

    if (employeeError) {
      throw new Error(`Failed to search employees: ${employeeError.message}`);
    }

    if (!employees || employees.length === 0) {
      return [];
    }

    const employeeIds = employees.map((emp) => emp.id);

    // Get shifts for matching employees
    const { data, error } = await supabase
      .from("shifts")
      .select(
        `
    *,
    employee:profiles!shifts_employee_id_fkey (
      first_name,
      last_name
    )
  `
      )
      .in("employee_id", employeeIds)
      .order("time_start", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch shifts: ${error.message}`);
    }

    return data || [];
  }
}
