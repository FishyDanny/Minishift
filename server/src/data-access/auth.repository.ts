import { pool } from '../utils/database';

/**
 * Users assignable to a shift requiring the given role set, filtered to
 * those with an availability window that covers [startTime, endTime]
 * (start <= startTime AND end >= endTime).
 *
 * Replaces the N+1 Supabase pattern (one availability query per profile)
 * with a single EXISTS subquery.
 */
export const getAssignableUsers = async (
  role: string[],
  companyId: string,
  startTime: string,
  endTime: string,
) => {
  const { rows } = await pool.query(
    `SELECT id, first_name, last_name
     FROM profiles
     WHERE role = ANY($1::text[])
       AND company_id = $2
       AND EXISTS (
       SELECT 1 FROM availabilities a
         WHERE a.employee_id = profiles.id
           AND a.start <= $3::timestamptz
           AND a."end" >= $4::timestamptz
     )`,
    [role, companyId, startTime, endTime],
  );

  return rows;
};
