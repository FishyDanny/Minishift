import { supabase } from '../utils/database';
import { AvailabilityEntry } from '../../../shared/types/availability.types';

/**
 * Get all employees for a specific company
 */
export const getEmployeesByCompany = async (company_id: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('company_id', company_id);

  if (error) {
    throw new Error(`Failed to fetch employees: ${error.message}`);
  }

  return data || [];
};

/**
 * Get availabilities for specific employees within a date range
 */
export const getAvailabilitiesByEmployeesAndDateRange = async (
  employeeIds: string[],
  startDate: string,
  endDate: string,
) => {
  const { data, error } = await supabase
    .from('availabilities')
    .select('employee_id, start, end')
    .in('employee_id', employeeIds)
    .gte('start', startDate)
    .lte('start', endDate);

  if (error) {
    throw new Error(`Failed to fetch availabilities: ${error.message}`);
  }

  return data || [];
};

type CreateAvailabilityPayload = Partial<AvailabilityEntry> & {
  employee_id: string;
  start: string;
  end: string;
};

export const createAvailability = async (
  availability: CreateAvailabilityPayload,
) => {
  const { data, error } = await supabase
    .from('availabilities')
    .insert([
      {
        employee_id: availability.employee_id,
        start: availability.start,
        end: availability.end,
        repeat: availability.repeat || 'None',
        repeat_end: availability.repeatEnd || null,
        parent_id: availability.parent_id || null,
      },
    ])
    .select();

  if (error) {
    throw new Error(`Failed to create avail: ${error.message}`);
  }

  return data[0];
};
