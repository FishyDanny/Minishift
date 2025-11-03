import { supabase } from '../utils/database';
import { Shift } from '../../../shared/types/shift.types';
import { Role } from '../../../shared/types';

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
  role: Role,
  roster: number,
  userId: string,
  companyId: string,
  isOvernight: boolean,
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

export const getShiftsByEmployee = async (employeeId: string) => {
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
};

export const getUserCompanyId = async (employeeId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', employeeId)
    .single();

  if (error || !data) {
    throw new Error('Failed to fetch user company information');
  }

  return data.company_id;
};

export const getShiftsByCompany = async (companyId: string) => {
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
    .eq('company_id', companyId)
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch department shifts: ${error.message}`);
  }

  return data || [];
};

export const searchEmployeesByFirstName = async (
  companyId: string,
  searchName: string,
) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('company_id', companyId)
    .ilike('first_name', `%${searchName}%`);

  if (error) {
    throw new Error(`Failed to search employees: ${error.message}`);
  }

  return data || [];
};

export const getShiftsByEmployeeIds = async (employeeIds: string[]) => {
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
};

export const getUnassignedShiftsByCompanyAndDateRange = async (
  companyId: string,
  startISO: string,
  endISO: string,
) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('id, time_start, time_end, location, role_tag, status')
    .eq('company_id', companyId)
    .is('employee_id', null)
    .gte('time_start', startISO)
    .lte('time_start', endISO)
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch unassigned shifts: ${error.message}`);
  }

  return data || [];
};

export const updateShiftEmployee = async (
  shiftId: number,
  employeeId: string,
) => {
  const { error } = await supabase
    .from('shifts')
    .update({ employee_id: employeeId })
    .eq('id', shiftId);

  if (error) {
    console.error(`Failed to assign shift ${shiftId}:`, error);
    throw error;
  }
};

export const getAssignedShiftsByCompany = async (companyId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('id, employee_id, time_start, time_end')
    .eq('company_id', companyId)
    .not('employee_id', 'is', null);

  if (error) {
    console.error('Supabase error fetching shifts:', error);
    return [];
  }

  return data || [];
};
