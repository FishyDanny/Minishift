import { supabase } from '../utils/database';
import { Shift as SharedShift } from '../../../shared/types/shift.types';
import { getBiddableRoles } from '../utils/roles';
import { BidCountRow, ShiftBidRow } from '../../../shared/types/bid.types';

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

  const { data, error } = await supabase
    .from('shift_bid_counts')
    .select('shift_id, bid_count')
    .in('shift_id', shiftIds);

  if (error) throw new Error(`Failed to fetch bid counts: ${error.message}`);

  const map: Record<number, number> = {};
  (data as BidCountRow[] | null)?.forEach((row) => {
    map[row.shift_id] = row.bid_count;
  });

  return map;
};

/**
 * Fetch available shifts for bidding based on role hierarchy
 * Employees can bid on shifts at or below their role level
 * Admins cannot bid on any shifts
 */
export const fetchAvailableShifts = async (
  companyId: string,
  role: string,
  excludePast = true,
): Promise<ShiftListItem[]> => {
  const biddableRoles = getBiddableRoles(role);

  // If no biddable roles (e.g., admin), return empty array
  if (biddableRoles.length === 0) {
    return [];
  }

  let query = supabase
    .from('shifts')
    .select(
      'id, company_id, employee_id, role_tag, location, status, date, time_start, time_end',
    )
    .eq('company_id', companyId)
    .is('employee_id', null)
    .in('status', ['scheduled', 'cancelled'])
    .in('role_tag', biddableRoles);

  if (excludePast) {
    const nowIso = new Date().toISOString();
    query = query.gte('time_end', nowIso);
  }

  const { data, error } = await query.order('time_start', {
    ascending: true,
    nullsFirst: true,
  });

  if (error)
    throw new Error(`Failed to fetch available shifts: ${error.message}`);

  return (data as ShiftListItem[] | null) ?? [];
};

export const fetchMyBidShiftIds = async (
  companyId: string,
  bidderId: string,
): Promise<number[]> => {
  const { data, error } = await supabase
    .from('shift_bids')
    .select('shift_id')
    .eq('company_id', companyId)
    .eq('bidder_id', bidderId);

  if (error) throw new Error(`Failed to fetch my bids: ${error.message}`);
  return (data as ShiftBidRow[] | null)?.map((r) => r.shift_id) ?? [];
};

export const fetchShiftsByIds = async (
  companyId: string,
  shiftIds: number[],
): Promise<ShiftListItem[]> => {
  if (shiftIds.length === 0) return [];

  const { data, error } = await supabase
    .from('shifts')
    .select(
      'id, company_id, employee_id, role_tag, location, status, date, time_start, time_end',
    )
    .eq('company_id', companyId)
    .in('id', shiftIds)
    .order('time_start', { ascending: true });

  if (error) throw new Error(`Failed to fetch shifts: ${error.message}`);
  return (data as ShiftListItem[]) || [];
};

export const insertBidIfNotExists = async (
  companyId: string,
  shiftId: number,
  bidderId: string,
) => {
  const { data, error, status } = await supabase
    .from('shift_bids')
    .upsert(
      { shift_id: shiftId, bidder_id: bidderId, company_id: companyId },
      { onConflict: 'shift_id,bidder_id', ignoreDuplicates: true },
    )
    .select();

  if (error) throw new Error(`Failed to place bid: ${error.message}`);
  return { created: (data || []).length > 0, status };
};

export const deleteBid = async (shiftId: number, bidderId: string) => {
  const { error } = await supabase
    .from('shift_bids')
    .delete()
    .eq('shift_id', shiftId)
    .eq('bidder_id', bidderId);

  if (error) throw new Error(`Failed to withdraw bid: ${error.message}`);
};
