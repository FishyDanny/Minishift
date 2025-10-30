import { supabase } from '../utils/database';
import { Shift } from '../models/shift.model';

export const getShiftById = async (shiftId: number) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('id', shiftId as number);

  if (error) throw new Error(error.message);
  return data[0];
};

export const createShift = async (
  shiftStart: Date,
  shiftEnd: Date,
  role: Enumerator,
  roster: number,
  userId: string,
  companyId: string,
  isOvernight: boolean
) => {
  const { data, error } = await supabase
    .from('shifts')
    .insert({
      time_start: shiftStart,
      time_end: shiftEnd,
      role_tag: role,
      roster_id: roster,
      created_by: userId,
      company_id: companyId,
      is_overnight: isOvernight,
    })
    .select();
  if (error) throw new Error(error.message);
  return data[0];
};

export const assignShift = async (newShift: Shift, employeeId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .update({ employee_id: employeeId })
    .eq('id', newShift.id)
    .select();

  if (error || !data)
    throw new Error(
      `Failed to assign shift ${newShift.id} to employee ${employeeId}: ${error?.message}`,
    );

  return data[0];
};
