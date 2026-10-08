import { pool } from '../utils/database';
import type { RosterViolation } from '../../../shared/types/roster.types';

export interface AnalyticsShift {
  id: number;
  employeeId: string | null;
  name: string | null;
  start: Date;
  end: Date;
}

export interface ReceiptViolations {
  violations: RosterViolation[];
}

export interface ActivityCounts {
  tradesRequested: number;
  tradesApproved: number;
  tradesRejected: number;
  bidsPlaced: number;
}

/** Most shifts one overview reads, a guard on memory (26 weeks of a big venue). */
export const MAX_ANALYTICS_SHIFTS = 20000;

interface ShiftRow {
  id: number;
  employee_id: string | null;
  name: string | null;
  time_start: Date;
  time_end: Date;
}

/**
 * Every shift the company has starting in [from, to) that has not been
 * cancelled, with its holder's name. One indexed range read
 * (idx_shifts_company_time).
 */
export async function getShiftsForAnalytics(
  companyId: string,
  from: Date,
  to: Date,
): Promise<AnalyticsShift[]> {
  const { rows } = await pool.query<ShiftRow>(
    `SELECT s.id, s.employee_id,
            nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), '') AS name,
            s.time_start, s.time_end
       FROM shifts s
       LEFT JOIN profiles p ON p.id = s.employee_id AND p.company_id = s.company_id
      WHERE s.company_id = $1
        AND s.time_start >= $2 AND s.time_start < $3
        AND s.status <> 'cancelled'
      ORDER BY s.time_start
      LIMIT $4`,
    [companyId, from, to, MAX_ANALYTICS_SHIFTS],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    employeeId: r.employee_id,
    name: r.name,
    start: r.time_start,
    end: r.time_end,
  }));
}

/** What each publish in [fromDate, toDate] recorded as a breach. */
export async function getReceiptViolations(
  companyId: string,
  fromDate: string,
  toDate: string,
): Promise<ReceiptViolations[]> {
  const { rows } = await pool.query<{ violations: RosterViolation[] }>(
    `SELECT violations FROM roster_publish_receipts
      WHERE company_id = $1 AND week_start >= $2::date AND week_start <= $3::date`,
    [companyId, fromDate, toDate],
  );
  return rows.map((r) => ({ violations: r.violations ?? [] }));
}

/** Trade and bid activity created in [from, to). */
export async function getActivityCounts(
  companyId: string,
  from: Date,
  to: Date,
): Promise<ActivityCounts> {
  const { rows } = await pool.query<ActivityCounts>(
    `SELECT
       (SELECT count(*)::int FROM trades
         WHERE company_id = $1 AND created_at >= $2 AND created_at < $3) AS "tradesRequested",
       (SELECT count(*)::int FROM trades
         WHERE company_id = $1 AND created_at >= $2 AND created_at < $3
           AND manager_review_status = 'approved') AS "tradesApproved",
       (SELECT count(*)::int FROM trades
         WHERE company_id = $1 AND created_at >= $2 AND created_at < $3
           AND manager_review_status = 'rejected') AS "tradesRejected",
       (SELECT count(*)::int FROM shift_bids
         WHERE company_id = $1 AND created_at >= $2 AND created_at < $3) AS "bidsPlaced"`,
    [companyId, from, to],
  );
  return rows[0];
}
