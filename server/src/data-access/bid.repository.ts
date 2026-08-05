import { pool } from '../utils/database';
import { Shift as SharedShift } from '../../../shared/types/shift.types';

type SharedBase = Pick<
  SharedShift,
  | 'company_id'
  | 'employee_id'
  | 'role_tag'
  | 'location'
  | 'status'
  | 'time_start'
  | 'time_end'
>;

export type ShiftListItem = Omit<SharedBase, 'location'> & {
  id: number;
  location: string | null;
  date: string | null;
};

export type ShiftWithCount = ShiftListItem & { bid_count: number };

export const fetchBidCountsForShiftIds = async (
  shiftIds: number[],
): Promise<Record<number, number>> => {
  if (shiftIds.length === 0) return {};

  const { rows } = await pool.query(
    `SELECT shift_id, bid_count FROM shift_bid_counts
     WHERE shift_id = ANY($1::bigint[])`,
    [shiftIds],
  );

  const map: Record<number, number> = {};
  rows.forEach((row: { shift_id: number; bid_count: number }) => {
    map[row.shift_id] = row.bid_count;
  });
  return map;
};

export const fetchAvailableShifts = async (
  companyId: string,
  role: string,
  excludePast = true,
): Promise<ShiftListItem[]> => {
  let sql = `SELECT id, company_id, employee_id, role_tag, location, status,
                   date, time_start, time_end
            FROM shifts
            WHERE company_id = $1
              AND employee_id IS NULL
              AND status = ANY($2::text[])
              AND role_tag = $3`;
  const params: Array<string | string[]> = [
    companyId,
    ['scheduled', 'cancelled'],
    role,
  ];

  if (excludePast) {
    sql += ` AND time_end >= $4::timestamptz`;
    params.push(new Date().toISOString());
  }

  sql += ` ORDER BY date ASC NULLS LAST, time_start ASC NULLS FIRST, id ASC`;

  const { rows } = await pool.query(sql, params);
  return rows as ShiftListItem[];
};

export const fetchMyBidShiftIds = async (
  companyId: string,
  bidderId: string,
): Promise<number[]> => {
  const { rows } = await pool.query(
    `SELECT shift_id FROM shift_bids
     WHERE company_id = $1 AND bidder_id = $2`,
    [companyId, bidderId],
  );
  return rows.map((r: { shift_id: number }) => r.shift_id);
};

export const fetchShiftsByIds = async (
  companyId: string,
  shiftIds: number[],
): Promise<ShiftListItem[]> => {
  if (shiftIds.length === 0) return [];

  const { rows } = await pool.query(
    `SELECT id, company_id, employee_id, role_tag, location, status,
            date, time_start, time_end
     FROM shifts
     WHERE company_id = $1 AND id = ANY($2::bigint[])
     ORDER BY date ASC, time_start ASC, id ASC`,
    [companyId, shiftIds],
  );
  return rows as ShiftListItem[];
};

export const insertBidIfNotExists = async (
  companyId: string,
  shiftId: number,
  bidderId: string,
) => {
  // ON CONFLICT DO NOTHING replaces Supabase's
  // upsert({ onConflict, ignoreDuplicates: true }).
  const { rowCount } = await pool.query(
    `INSERT INTO shift_bids (shift_id, bidder_id, company_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (shift_id, bidder_id) DO NOTHING`,
    [shiftId, bidderId, companyId],
  );
  return { created: (rowCount ?? 0) > 0 };
};

export const deleteBid = async (shiftId: number, bidderId: string) => {
  await pool.query(
    `DELETE FROM shift_bids WHERE shift_id = $1 AND bidder_id = $2`,
    [shiftId, bidderId],
  );
};

/**
 * Fetch all bidder IDs for a given shift
 */
export const fetchBidderIdsForShift = async (
  companyId: string,
  shiftId: number,
): Promise<string[]> => {
  const { rows } = await pool.query(
    `SELECT bidder_id FROM shift_bids
     WHERE company_id = $1 AND shift_id = $2`,
    [companyId, shiftId],
  );
  return rows.map((r: { bidder_id: string }) => String(r.bidder_id));
};
