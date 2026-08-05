import { pool } from '../utils/database';
import { EmployeeSubset } from '../../../shared/types';
import { AvailabilitySubset } from '../../../shared/types/availability.types';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../shared/types/availability.types';

/**
 * Get all employees for a company with their roles
 */
export async function getEmployeesByCompany(
  company_id: string,
): Promise<EmployeeSubset[]> {
  const { rows } = await pool.query(
    `SELECT id, role, first_name, last_name
     FROM profiles WHERE company_id = $1`,
    [company_id],
  );
  return rows;
}

/**
 * Get availabilities for specific employees within a date range.
 * Filter is on the start column only (start in [startISO, endISO]),
 * matching the original Supabase query.
 */
export async function getAvailabilitiesByEmployeesAndDateRange(
  employee_ids: string[],
  startISO: string,
  endISO: string,
): Promise<AvailabilitySubset[]> {
  const { rows } = await pool.query(
    `SELECT id, employee_id, start, "end"
     FROM availabilities
     WHERE employee_id = ANY($1::uuid[])
       AND start >= $2::timestamptz
       AND start <= $3::timestamptz
     ORDER BY start ASC`,
    [employee_ids, startISO, endISO],
  );
  return rows;
}

export const getAvailabilities = async (
  employeeIds: string[],
  startDate: string,
  endDate: string,
) => {
  const { rows } = await pool.query(
    `SELECT * FROM availabilities
     WHERE employee_id = ANY($1::uuid[])
       AND start >= $2::timestamptz
       AND start <= $3::timestamptz`,
    [employeeIds, startDate, endDate],
  );
  return rows;
};

export const getAvailabilitiesByEmployee = async (employeeId: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM availabilities WHERE employee_id = $1`,
    [employeeId],
  );
  return rows;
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
  const { rows } = await pool.query(
    `INSERT INTO availabilities
       (employee_id, start, "end", repeat, repeat_end, parent_id, company_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      availability.employee_id,
      availability.start,
      availability.end,
      availability.repeat,
      availability.repeat_end || null,
      availability.parent_id || null,
      availability.company_id,
    ],
  );
  return rows[0];
};

export const deleteAvailabilities = async (ids: string[]) => {
  const { rows } = await pool.query(
    `DELETE FROM availabilities WHERE id = ANY($1::uuid[]) RETURNING *`,
    [ids],
  );
  return rows;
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
  const { rows } = await pool.query(
    `UPDATE availabilities
     SET start = $1, "end" = $2, repeat = $3, repeat_end = $4,
         parent_id = $5, full_day = $6, company_id = $7
     WHERE id = $8 AND company_id = $7
     RETURNING *`,
    [
      start,
      end,
      repeat,
      repeat_end || null,
      parent_id ?? null,
      full_day ?? false,
      company_id,
      id,
    ],
  );
  return rows[0];
};

export async function getAvailabilitySeries(
  id: string,
): Promise<AvailabilityEntry[]> {
  if (!id) return [];

  const { rows } = await pool.query(
    `SELECT * FROM availabilities
     WHERE id = $1::uuid OR parent_id = $1::uuid
     ORDER BY created_at ASC`,
    [id],
  );
  return rows;
}
