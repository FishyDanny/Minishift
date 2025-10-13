import { supabase } from "../utils/database";
import { Shift } from "../models/shift.model";
import { getShiftById, createShift } from "../data-access/shift.repository";

export class ShiftService {
    static async getShiftsByEmployee(employeeId: string): Promise<Shift[]> {
        const {data, error} = await supabase
            .from('shifts')
            .select('*')
            .eq('employee_id', employeeId)
            .eq('status', 'scheduled')
            .order('time_start', { ascending: true });

            if (error) {
                throw new Error(`Error fetching shifts for employee ${employeeId}: ${error.message}`);
            }
            return data || [];
        }

    static async getShiftById(shiftId: number) {
        return await getShiftById(shiftId as number);
    }

    static async createShift(shiftStart: Date, shiftEnd: Date, role: Enumerator, roster: number) {
        return await createShift(shiftStart as Date, shiftEnd as Date, role as Enumerator, roster as number);
    }
}

     
