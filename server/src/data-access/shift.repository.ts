import { supabase } from '../utils/database';
import { Shift } from '../../../shared/types/shift.types';

export const getShiftById = async (shiftId: number): Promise<Shift> => {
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
    .eq('id', shiftId)
    .single();

  if (error) {
    console.error('Supabase error:', error);
    throw new Error(error.message);
  }
  if (!data) throw new Error(`Shift with id ${shiftId} not found`);

  if (!data.employee) {
    return {
      id: data.id.toString(),
      employee_id: data.employee_id,
      company_id: data.company_id,
      time_start: new Date(data.time_start),
      time_end: new Date(data.time_end),
      location: data.location,
      role_tag: data.role_tag,
      status: data.status,
      created_at: data.created_at,
      employee: {
        first_name: 'Unassigned',
        last_name: '',
      },
      is_trading: data.is_trading,
    } as Shift;
  }

  return {
    id: data.id.toString(),
    employee_id: data.employee_id,
    company_id: data.company_id,
    time_start: new Date(data.time_start),
    time_end: new Date(data.time_end),
    location: data.location,
    role_tag: data.role_tag,
    status: data.status,
    created_at: data.created_at,
    employee: {
      first_name: data.employee.first_name,
      last_name: data.employee.last_name,
    },
    is_trading: data.is_trading,
  } as Shift;
};

export const createShift = async (
  shiftStart: Date,
  shiftEnd: Date,
  role: Enumerator,
  roster: number,
  userId: string,
  companyId: string,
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
