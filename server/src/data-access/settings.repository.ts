import { pool } from '../utils/database';
import {
  DEFAULT_COMPLIANCE_LIMITS,
  DEFAULT_TIMEZONE,
  type ComplianceLimits,
  type CompanySettings,
} from '../../../shared/types/settings.types';

interface SettingsRow {
  company_id: string;
  company_name: string | null;
  max_daily_hours: string | number;
  max_monthly_hours: string | number;
  min_rest_hours: string | number;
  timezone: string;
  updated_at: Date | string;
  confirmed?: boolean;
}

// NUMERIC comes back from pg as a string to avoid float precision loss.
const num = (v: string | number): number =>
  typeof v === 'number' ? v : Number(v);

const toSettings = (row: SettingsRow): CompanySettings => ({
  companyId: row.company_id,
  companyName: row.company_name ?? '',
  maxDailyHours: num(row.max_daily_hours),
  maxMonthlyHours: num(row.max_monthly_hours),
  minRestHours: num(row.min_rest_hours),
  timezone: row.timezone,
  updatedAt:
    row.updated_at instanceof Date
      ? row.updated_at.toISOString()
      : String(row.updated_at),
  confirmed: row.confirmed ?? true,
});

/**
 * Settings for a company, falling back to the statutory defaults when the
 * company has never saved its own. Always returns a row so callers never have
 * to special-case a missing configuration.
 */
export const getCompanySettings = async (
  companyId: string,
): Promise<CompanySettings> => {
  const { rows } = await pool.query<SettingsRow>(
    `SELECT c.id AS company_id,
            c.name AS company_name,
            COALESCE(s.max_daily_hours, $2)   AS max_daily_hours,
            COALESCE(s.max_monthly_hours, $3) AS max_monthly_hours,
            COALESCE(s.min_rest_hours, $4)    AS min_rest_hours,
            COALESCE(s.timezone, $5)          AS timezone,
            COALESCE(s.updated_at, c.created_at) AS updated_at,
            (s.company_id IS NOT NULL) AS confirmed
     FROM companies c
     LEFT JOIN company_settings s ON s.company_id = c.id
     WHERE c.id = $1`,
    [
      companyId,
      DEFAULT_COMPLIANCE_LIMITS.maxDailyHours,
      DEFAULT_COMPLIANCE_LIMITS.maxMonthlyHours,
      DEFAULT_COMPLIANCE_LIMITS.minRestHours,
      DEFAULT_TIMEZONE,
    ],
  );

  if (!rows[0]) throw new Error('Company not found');
  return toSettings(rows[0]);
};

/** Upsert the compliance thresholds for a company. */
export const saveComplianceLimits = async (
  companyId: string,
  limits: ComplianceLimits,
  timezone: string,
): Promise<CompanySettings> => {
  await pool.query(
    `INSERT INTO company_settings
       (company_id, max_daily_hours, max_monthly_hours, min_rest_hours, timezone, updated_at)
     VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (company_id) DO UPDATE
       SET max_daily_hours   = EXCLUDED.max_daily_hours,
           max_monthly_hours = EXCLUDED.max_monthly_hours,
           min_rest_hours    = EXCLUDED.min_rest_hours,
           timezone          = EXCLUDED.timezone,
           updated_at        = now()`,
    [
      companyId,
      limits.maxDailyHours,
      limits.maxMonthlyHours,
      limits.minRestHours,
      timezone,
    ],
  );
  return getCompanySettings(companyId);
};
