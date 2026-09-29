import { pool } from '../utils/database';
import type { Shift } from '../../../shared/types/shift.types';

export const insertRoster = async (
  date: string,
  rosterName: string,
  shifts: number[],
  companyId: string,
  createdBy: string,
  assigned?: number,
) => {
  const { rows } = await pool.query(
    `INSERT INTO rosters
       (date, roster_name, shifts, assigned, company_id, created_by)
     VALUES ($1, $2, $3::jsonb, $4, $5, $6)
     RETURNING *`,
    [
      date,
      rosterName,
      JSON.stringify(shifts),
      assigned ?? 0,
      companyId,
      createdBy,
    ],
  );
  return rows[0];
};

export const getRoster = async (date: string, companyId: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM rosters
     WHERE date = $1 AND company_id = $2
     ORDER BY created_at ASC`,
    [date, companyId],
  );
  return rows;
};

export const getRosterFromId = async (id: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM rosters WHERE id = $1 ORDER BY created_at ASC`,
    [id],
  );
  return rows;
};

export const updateRoster = async (shiftId: number, rosterId: number) => {
  // Atomic JSONB array append (replaces the non-atomic read-modify-write).
  // shifts is a JSON array of ids; concatenate the single-element array.
  const { rows } = await pool.query(
    `UPDATE rosters
     SET shifts = shifts || $2::jsonb
     WHERE id = $1
     RETURNING *`,
    [rosterId, JSON.stringify([shiftId])],
  );
  return rows[0];
};

export const deleteRoster = async (id: string) => {
  await pool.query(`DELETE FROM rosters WHERE id = $1`, [id]);
};

/**
 * Every shift a company has in an instant range, with the assignee's name
 * attached so the publish audit can say who breaches a limit rather than
 * printing a UUID.
 *
 * Ordered by start time because the rest-period check walks consecutive
 * shifts and depends on the ordering.
 */
export const getShiftsInRange = async (
  companyId: string,
  from: string,
  to: string,
): Promise<Shift[]> => {
  const { rows } = await pool.query<Shift>(
    `SELECT s.id, s.employee_id, s.company_id, s.time_start, s.time_end,
            s.location, s.role_tag, s.status, s.created_at, s.is_trading,
            CASE WHEN p.id IS NULL THEN NULL
                 ELSE json_build_object(
                        'first_name', p.first_name,
                        'last_name',  p.last_name)
            END AS employee
     FROM shifts s
     LEFT JOIN profiles p ON p.id = s.employee_id
     WHERE s.company_id = $1
       AND s.time_start >= $2
       AND s.time_start <= $3
     ORDER BY s.time_start ASC`,
    [companyId, from, to],
  );
  return rows;
};

/** Roster ids a company has covering an instant range. */
export const getRosterIdsInRange = async (
  companyId: string,
  from: string,
  to: string,
): Promise<{ id: number; published_at: string | null }[]> => {
  const { rows } = await pool.query<{
    id: number;
    published_at: string | null;
  }>(
    `SELECT id, published_at
     FROM rosters
     WHERE company_id = $1
       AND date >= $2::timestamptz::date
       AND date <= $3::timestamptz::date
     ORDER BY date ASC`,
    [companyId, from, to],
  );
  return rows;
};

/**
 * Stamp a set of rosters as published.
 *
 * Scoped by company_id as well as id: the ids arrive from the client, and a
 * roster id is a guessable sequential integer, so filtering on id alone would
 * let one venue publish another's week.
 */
export const markRostersPublished = async (
  companyId: string,
  rosterIds: number[],
  publishedBy: string,
): Promise<number[]> => {
  const { rows } = await pool.query<{ id: number }>(
    `UPDATE rosters
     SET published_at = now(), published_by = $3
     WHERE company_id = $1 AND id = ANY($2::bigint[])
     RETURNING id`,
    [companyId, rosterIds, publishedBy],
  );
  return rows.map((r) => r.id);
};
