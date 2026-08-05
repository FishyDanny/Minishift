import { pool } from '../utils/database';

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
