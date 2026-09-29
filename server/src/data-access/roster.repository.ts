import { pool } from '../utils/database';

export const insertRoster = async (
  date: string,
  rosterName: string,
  shifts: number[],
  companyId: string,
  createdBy: string | null,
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
  // Idempotent: creating a shift now attaches it server-side, and the roster
  // page still sends this append afterwards, so a second one is a no-op
  // rather than a duplicate entry.
  const { rows } = await pool.query(
    `UPDATE rosters
     SET shifts = CASE
       WHEN COALESCE(shifts, '[]'::jsonb) @> $2::jsonb THEN shifts
       ELSE COALESCE(shifts, '[]'::jsonb) || $2::jsonb
     END
     WHERE id = $1
     RETURNING *`,
    [rosterId, JSON.stringify([Number(shiftId)])],
  );
  return rows[0];
};

/**
 * The company's roster for a calendar date (YYYY-MM-DD, venue-local), created
 * if the date has none yet. The roster page shows only shifts listed on a
 * roster for the day, so a shift with no roster is invisible there. When a
 * date has several rosters the earliest wins, matching the page's order.
 */
export const findOrCreateRosterForDate = async (
  companyId: string,
  date: string,
  createdBy: string | null,
): Promise<number> => {
  const { rows } = await pool.query<{ id: number }>(
    `SELECT id FROM rosters
     WHERE company_id = $1 AND date = $2
     ORDER BY created_at ASC
     LIMIT 1`,
    [companyId, date],
  );
  if (rows.length > 0) return rows[0].id;

  const created = await insertRoster(
    date,
    `Roster ${date}`,
    [],
    companyId,
    createdBy,
  );
  return created.id;
};

export const deleteRoster = async (id: string) => {
  await pool.query(`DELETE FROM rosters WHERE id = $1`, [id]);
};
