import { supabase } from '../utils/database';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../shared/types/availability.types';
interface Availability {
  id: string;
  employee_id: string;
  start: string;
  end: string;
}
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
 * This function assumes your database already stores expanded availabilities
 * (i.e., repeating availabilities are pre-generated as individual records)
 */
export async function getAvailabilitiesByEmployeesAndDateRange(
  employee_ids: string[],
  startISO: string,
  endISO: string,
): Promise<Availability[]> {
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

/**
 * Choles func
 */
export const getAvailabilities = async (
  employeeIds: string[],
  startDate: string,
  endDate: string,
) => {
  const { data, error } = await supabase
    .from('availabilities')
    .select('*')
    .in('employee_id', employeeIds)
    .gte('start', startDate)
    .lte('start', endDate);

  if (error) {
    throw new Error(`Failed to fetch availabilities: ${error.message}`);
  }

  return data || [];
};

export const getAvailabilitiesByEmployee = async (employeeId: string) => {
  const { data, error } = await supabase
    .from('availabilities')
    .select('*')
    .eq('employee_id', employeeId);

  if (error) {
    throw new Error(`Failed to fetch availabilities: ${error.message}`);
  }

  return data || [];
};

type CreateAvailabilityPayload = Partial<AvailabilityEntry> & {
  employee_id: string;
  start: string;
  end: string;
  repeat: RepeatOptions;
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
        repeat: availability.repeat,
        repeat_end: availability.repeat_end || undefined,
        parent_id: availability.parent_id || undefined,
        company_id: availability.company_id,
      },
    ])
    .select();

  if (error) {
    throw new Error(`Failed to create avail: ${error.message}`);
  }

  return data[0];
};

export const deleteAvailability = async (id: string) => {
  const { data, error } = await supabase
    .from('availabilities')
    .delete()
    .eq('id', id)
    .select();

  if (error) {
    throw new Error(`Failed to delete availability: ${error.message}`);
  }

  return data[0];
};

export const updateAvailability = async (
  availability: Partial<AvailabilityEntry> & { id: string },
) => {
  const {
    id,
    start,
    end,
    repeat,
    repeat_end,
    parent_id,
    full_day,
    company_id,
  } = availability;

  const { data, error } = await supabase
    .from('availabilities')
    .update({
      start,
      end,
      repeat,
      repeat_end: repeat_end || undefined,
      parent_id: parent_id || undefined,
      full_day,
      company_id,
    })
    .eq('id', id)
    .eq('company_id', company_id)
    .select();

  if (error) {
    throw new Error(`Failed to update availability: ${error.message}`);
  }

  return data[0];
};

export async function getAvailabilitySeries(
  parent_id: string,
): Promise<AvailabilityEntry[]> {
  if (!parent_id) return [];

  const { data, error } = await supabase
    .from('availabilities')
    .select('*')
    .or(`id.eq.${parent_id},parent_id.eq.${parent_id}`);

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
}

export async function getAvailabilityById(
  id: string,
): Promise<AvailabilityEntry[]> {
  if (!id) return [];

  const { data, error } = await supabase
    .from('availabilities')
    .select('*')
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
}
