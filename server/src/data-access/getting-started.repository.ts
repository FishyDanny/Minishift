import { pool } from '../utils/database';

/** Raw counts behind the getting-started checklist. */
export interface OnboardingCounts {
  staff_count: number;
  availability_count: number;
  shift_count: number;
  assigned_shift_count: number;
  published_roster_count: number;
  settings_saved: boolean;
  has_sample_data: boolean;
}

/**
 * Every count the checklist needs, in one round trip.
 *
 * This runs on each dashboard load for the owner, so it is a single query of
 * scalar subqueries rather than six sequential ones. Each subquery is
 * company-scoped and hits an existing company_id index.
 */
export const getOnboardingCounts = async (
  companyId: string,
): Promise<OnboardingCounts> => {
  const { rows } = await pool.query<OnboardingCounts>(
    `SELECT
       (SELECT count(*) FROM profiles       WHERE company_id = $1)::int AS staff_count,
       (SELECT count(*) FROM availabilities WHERE company_id = $1)::int AS availability_count,
       (SELECT count(*) FROM shifts         WHERE company_id = $1)::int AS shift_count,
       (SELECT count(*) FROM shifts         WHERE company_id = $1
                                              AND employee_id IS NOT NULL)::int AS assigned_shift_count,
       (SELECT count(*) FROM rosters        WHERE company_id = $1
                                              AND published_at IS NOT NULL)::int AS published_roster_count,
       EXISTS (SELECT 1 FROM company_settings WHERE company_id = $1) AS settings_saved,
       EXISTS (SELECT 1 FROM profiles WHERE company_id = $1 AND is_sample) AS has_sample_data`,
    [companyId],
  );
  return rows[0];
};

/**
 * Remove everything the sample week created for a company.
 *
 * Ordered so that rows referencing a profile go before the profiles: shifts
 * hold employee_id and availabilities hold a NOT NULL employee_id, and the
 * latter would be deleted by cascade anyway — doing it explicitly keeps the
 * counts returned here honest.
 *
 * Only rows flagged is_sample are touched, so a venue that has started
 * entering real staff alongside the sample keeps them.
 */
export const clearSampleData = async (
  companyId: string,
): Promise<{ removed: number }> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const shifts = await client.query(
      'DELETE FROM shifts WHERE company_id = $1 AND is_sample',
      [companyId],
    );
    const availability = await client.query(
      'DELETE FROM availabilities WHERE company_id = $1 AND is_sample',
      [companyId],
    );
    const rosters = await client.query(
      'DELETE FROM rosters WHERE company_id = $1 AND is_sample',
      [companyId],
    );
    const profiles = await client.query(
      'DELETE FROM profiles WHERE company_id = $1 AND is_sample',
      [companyId],
    );

    await client.query('COMMIT');
    return {
      removed:
        (shifts.rowCount ?? 0) +
        (availability.rowCount ?? 0) +
        (rosters.rowCount ?? 0) +
        (profiles.rowCount ?? 0),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
