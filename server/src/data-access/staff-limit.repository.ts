import { pool } from '../utils/database';

/** Real people in a workspace, owner included; sample-week staff are not. */
export const countStaff = async (companyId: string): Promise<number> => {
  const { rows } = await pool.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM profiles
     WHERE company_id = $1 AND NOT COALESCE(is_sample, false)`,
    [companyId],
  );
  return rows[0]?.count ?? 0;
};

export const getCompanyPlan = async (
  companyId: string,
): Promise<string | null> => {
  const { rows } = await pool.query<{ plan: string | null }>(
    'SELECT plan FROM companies WHERE id = $1',
    [companyId],
  );
  return rows[0]?.plan ?? null;
};

/** The company an unused, unexpired invite code belongs to, if any. */
export const companyForInviteCode = async (
  code: string,
): Promise<string | null> => {
  const { rows } = await pool.query<{ company_id: string }>(
    `SELECT company_id FROM codes
     WHERE code = $1 AND is_valid
       AND (expires_at IS NULL OR expires_at > now())`,
    [code],
  );
  return rows[0]?.company_id ?? null;
};
