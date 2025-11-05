import { supabase } from '../utils/database';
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

  const { data, error } = await supabase
    .from('shift_bid_counts')
    .select('shift_id, bid_count')
    .in('shift_id', shiftIds);

  if (error) throw new Error(`Failed to fetch bid counts: ${error.message}`);

  const map: Record<number, number> = {};
  (data || []).forEach((row: { shift_id: number; bid_count: number }) => {
    map[row.shift_id] = row.bid_count;
  });
  return map;
};

export const fetchAvailableShifts = async (
  companyId: string,
  role: string,
  excludePast = true,
): Promise<ShiftListItem[]> => {
  let query = supabase
    .from('shifts')
    .select(
      'id, company_id, employee_id, role_tag, location, status, date, time_start, time_end',
    )
    .eq('company_id', companyId)
    .is('employee_id', null)
    .in('status', ['scheduled', 'cancelled'])
    .eq('role_tag', role);

  if (excludePast) {
    const nowIso = new Date().toISOString();
    query = query.gte('time_end', nowIso);
  }

  const { data, error } = await query
    .order('date', { ascending: true, nullsFirst: false })
    .order('time_start', { ascending: true, nullsFirst: true })
    .order('id', { ascending: true });

  if (error)
    throw new Error(`Failed to fetch available shifts: ${error.message}`);
  return (data as ShiftListItem[]) || [];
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
  return (data || []).map((r: { shift_id: number }) => r.shift_id);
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
    .order('date', { ascending: true })
    .order('time_start', { ascending: true })
    .order('id', { ascending: true });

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

/**
 * Fetch all bidder IDs for a given shift
 */
export const fetchBidderIdsForShift = async (
  companyId: string,
  shiftId: number,
): Promise<string[]> => {
  const { data, error } = await supabase
    .from('shift_bids')
    .select('bidder_id')
    .eq('company_id', companyId)
    .eq('shift_id', shiftId);

  if (error) throw new Error(`Failed to fetch bidders: ${error.message}`);
  return (data || []).map((r: { bidder_id: string }) => String(r.bidder_id));
};
