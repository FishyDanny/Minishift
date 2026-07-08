import { pool } from './database';

/**
 * Generic single-row lookup by id.
 * Replaces the Supabase `.from(table).select('*').eq('id', id).single()`
 * helper. Only ever called with table = 'profiles'.
 */
export async function findUser(table: string, id: string) {
  const { rows } = await pool.query(
    `SELECT * FROM ${table} WHERE id = $1`,
    [id],
  );

  if (rows.length === 0) {
    throw new Error(`User not found`);
  }

  return rows[0];
}