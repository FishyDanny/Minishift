import { supabase } from '../utils/database';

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
