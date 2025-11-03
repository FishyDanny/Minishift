import { supabase } from '../utils/database';
import { EmployeeSubset } from '../../../shared/types';
import { AvailabilitySubset } from '../../../shared/types/availability.types';

/**
 * Get all employees for a company with their roles
 */
export async function getEmployeesByCompany(
  company_id: string,
): Promise<EmployeeSubset[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, first_name, last_name')
    .eq('company_id', company_id);

  if (error) {
    throw new Error(`Failed to fetch employees: ${error.message}`);
  }

  return data || [];
}

/**
 * Get availabilities for specific employees within a date range
 * This function assumes your database already stores expanded availabilities
 * (i.e., repeating availabilities are pre-generated as individual records)
 */
export async function getAvailabilitiesByEmployeesAndDateRange(
  employee_ids: string[],
  startISO: string,
  endISO: string,
): Promise<AvailabilitySubset[]> {
  const { data, error } = await supabase
    .from('availabilities')
    .select('id, employee_id, start, end')
    .in('employee_id', employee_ids)
    .gte('start', startISO)
    .lte('start', endISO)
    .order('start', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch availabilities: ${error.message}`);
  }

  return data || [];
}
