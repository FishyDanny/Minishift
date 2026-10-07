import { pool } from '../utils/database';
import type {
  PublishReceipt,
  PublishReceiptSummary,
  ReceiptPersonHours,
  ReceiptShift,
  ReceiptTotals,
} from '../../../shared/types/receipt.types';
import type { RosterViolation } from '../../../shared/types/roster.types';
import type { ComplianceLimits } from '../../../shared/types/settings.types';

interface ReceiptRow {
  id: number;
  published_at: Date;
  published_by_name: string;
  week_start: string;
  week_end: string;
  timezone: string;
  limits: ComplianceLimits;
  totals: ReceiptTotals;
  violations: RosterViolation[];
  shifts?: ReceiptShift[];
  hours_by_person?: ReceiptPersonHours[];
}

export interface NewReceipt {
  companyId: string;
  publishedBy: string;
  weekStart: string;
  weekEnd: string;
  timezone: string;
  limits: ComplianceLimits;
  totals: ReceiptTotals;
  violations: RosterViolation[];
  shifts: ReceiptShift[];
  hoursByPerson: ReceiptPersonHours[];
}

const SUMMARY_COLUMNS = `id, published_at, published_by_name,
            to_char(week_start, 'YYYY-MM-DD') AS week_start,
            to_char(week_end, 'YYYY-MM-DD') AS week_end,
            timezone, limits, totals, violations`;

const summaryOf = (r: ReceiptRow): PublishReceiptSummary => ({
  id: Number(r.id),
  publishedAt: new Date(r.published_at).toISOString(),
  publishedByName: r.published_by_name,
  weekStart: r.week_start,
  weekEnd: r.week_end,
  timezone: r.timezone,
  limits: r.limits,
  totals: r.totals,
  violations: r.violations,
});

const fullOf = (r: ReceiptRow): PublishReceipt => ({
  ...summaryOf(r),
  shifts: r.shifts ?? [],
  hoursByPerson: r.hours_by_person ?? [],
});

/**
 * Save a receipt. The publisher's name is copied from their profile in the
 * same statement, scoped to the company, so a receipt cannot name someone
 * from another venue.
 */
export async function insertReceipt(input: NewReceipt): Promise<number> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO roster_publish_receipts
       (company_id, published_by, published_by_name, week_start, week_end,
        timezone, limits, totals, violations, shifts, hours_by_person)
     VALUES ($1, $2,
             COALESCE((SELECT trim(first_name || ' ' || last_name)
                       FROM profiles WHERE id = $2 AND company_id = $1),
                      'Unknown'),
             $3::date, $4::date, $5, $6::jsonb, $7::jsonb, $8::jsonb,
             $9::jsonb, $10::jsonb)
     RETURNING id`,
    [
      input.companyId,
      input.publishedBy,
      input.weekStart,
      input.weekEnd,
      input.timezone,
      JSON.stringify(input.limits),
      JSON.stringify(input.totals),
      JSON.stringify(input.violations),
      JSON.stringify(input.shifts),
      JSON.stringify(input.hoursByPerson),
    ],
  );
  return Number(rows[0].id);
}

/** Receipts whose week starts between two local dates, newest first. */
export async function listReceipts(
  companyId: string,
  fromDate: string,
  toDate: string,
): Promise<PublishReceiptSummary[]> {
  const { rows } = await pool.query<ReceiptRow>(
    `SELECT ${SUMMARY_COLUMNS}
     FROM roster_publish_receipts
     WHERE company_id = $1 AND week_start >= $2::date AND week_start <= $3::date
     ORDER BY published_at DESC, id DESC
     LIMIT 50`,
    [companyId, fromDate, toDate],
  );
  return rows.map(summaryOf);
}

/** One receipt in full, only if it belongs to the company. */
export async function getReceipt(
  companyId: string,
  id: number,
): Promise<PublishReceipt | null> {
  const { rows } = await pool.query<ReceiptRow>(
    `SELECT ${SUMMARY_COLUMNS}, shifts, hours_by_person
     FROM roster_publish_receipts
     WHERE company_id = $1 AND id = $2`,
    [companyId, id],
  );
  return rows.length === 0 ? null : fullOf(rows[0]);
}

/**
 * Whole receipts, shifts included, for weeks starting between two local
 * dates, oldest week first and the earliest publish first within a week.
 * Asks for at most `limit` rows; the caller passes one more than it will
 * accept so it can tell "exactly the cap" from "over it".
 */
export async function listReceiptsForExport(
  companyId: string,
  fromDate: string,
  toDate: string,
  limit: number,
): Promise<PublishReceipt[]> {
  const { rows } = await pool.query<ReceiptRow>(
    `SELECT ${SUMMARY_COLUMNS}, shifts, hours_by_person
     FROM roster_publish_receipts
     WHERE company_id = $1 AND week_start >= $2::date AND week_start <= $3::date
     ORDER BY week_start ASC, published_at ASC, id ASC
     LIMIT $4`,
    [companyId, fromDate, toDate, limit],
  );
  return rows.map(fullOf);
}
