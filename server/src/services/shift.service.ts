import { supabase } from "../utils/database";
import { Shift } from "../models/shift.model";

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
    }
