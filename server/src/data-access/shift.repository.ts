import { supabase } from '../utils/database';
import { Shift } from '../../../shared/types/shift.types';
import { Role } from '../../../shared/types';
import axios from 'axios';

export const getShiftById = async (shiftId: number): Promise<Shift> => {
  const { data, error } = await supabase
    .from('shifts')
    .select(
      `
      *,
      employee:profiles!shifts_employee_id_fkey (
        first_name,
        last_name
      )
    `,
    )
    .eq('id', shiftId)
    .single();

  if (error) {
    console.error('Supabase error:', error);
    throw new Error(error.message);
  }
  if (!data) throw new Error(`Shift with id ${shiftId} not found`);

  if (!data.employee) {
    return {
      id: data.id.toString(),
      employee_id: data.employee_id,
      company_id: data.company_id,
      time_start: new Date(data.time_start),
      time_end: new Date(data.time_end),
      location: data.location,
      role_tag: data.role_tag,
      status: data.status,
      created_at: data.created_at,
      employee: {
        first_name: 'Unassigned',
        last_name: '',
      },
      is_trading: data.is_trading,
    } as Shift;
  }

  return {
    id: data.id.toString(),
    employee_id: data.employee_id,
    company_id: data.company_id,
    time_start: new Date(data.time_start),
    time_end: new Date(data.time_end),
    location: data.location,
    role_tag: data.role_tag,
    status: data.status,
    created_at: data.created_at,
    employee: {
      first_name: data.employee.first_name,
      last_name: data.employee.last_name,
    },
    is_trading: data.is_trading,
  } as Shift;
};

export const createShift = async (
  shiftStart: Date,
  shiftEnd: Date,
  role: Role,
  roster: number,
  userId: string,
  companyId: string,
  isOvernight: boolean,
) => {
  const { data, error } = await supabase
    .from('shifts')
    .insert({
      time_start: shiftStart,
      time_end: shiftEnd,
      role_tag: role,
      roster_id: roster,
      created_by: userId,
      company_id: companyId,
      is_overnight: isOvernight,
    })
    .select();
  if (error) throw new Error(error.message);
  return data[0];
};

export const createShiftNoRoster = async (
  shiftStart: Date,
  shiftEnd: Date,
  role: Enumerator,
  userId: string,
  companyId: string,
  isOvernight: boolean,
) => {
  const { data, error } = await supabase
    .from('shifts')
    .insert({
      time_start: shiftStart,
      time_end: shiftEnd,
      role_tag: role,
      created_by: userId,
      company_id: companyId,
      is_overnight: isOvernight,
    })
    .select();

  if (error) throw new Error(error.message);
  return data[0];
};

export const patchRosterToShifts = async (
  shiftId: string,
  rosterId: string,
) => {
  const { data, error } = await supabase
    .from('shifts')
    .update({ roster_id: rosterId })
    .eq('id', shiftId);

  if (error) throw new Error(error.message);
  return data;
};

export const assignShift = async (newShift: Shift, employeeId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .update({ employee_id: employeeId })
    .eq('id', newShift.id)
    .select();

  if (error || !data)
    throw new Error(
      `Failed to assign shift ${newShift.id} to employee ${employeeId}: ${error?.message}`,
    );

  return data[0];
};

export const getShiftsByEmployee = async (employeeId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('employee_id', employeeId)
    .eq('status', 'scheduled')
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(
      `Error fetching shifts for employee ${employeeId}: ${error.message}`,
    );
  }
  return data || [];
};

export const getScheduledShiftsByEmployee = async (employeeId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .select(
      `
      *,
      employee:profiles!shifts_employee_id_fkey (
        first_name,
        last_name
      )
    `,
    )
    .eq('employee_id', employeeId)
    .eq('status', 'scheduled')
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(
      `Error fetching shifts for employee ${employeeId}: ${error.message}`,
    );
  }

  return data || [];
};

export const getUserCompanyId = async (employeeId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', employeeId)
    .single();

  if (error || !data) {
    throw new Error('Failed to fetch user company information');
  }

  return data.company_id;
};

export const getShiftsByCompany = async (companyId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .select(
      `
      *,
      employee:profiles!shifts_employee_id_fkey (
        first_name,
        last_name
      )
    `,
    )
    .eq('company_id', companyId)
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch department shifts: ${error.message}`);
  }

  return data || [];
};

export const searchEmployeesByFirstName = async (
  companyId: string,
  searchName: string,
) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('company_id', companyId)
    .ilike('first_name', `%${searchName}%`);

  if (error) {
    throw new Error(`Failed to search employees: ${error.message}`);
  }

  return data || [];
};

export const getShiftsByEmployeeIds = async (employeeIds: string[]) => {
  const { data, error } = await supabase
    .from('shifts')
    .select(
      `
    *,
    employee:profiles!shifts_employee_id_fkey (
      first_name,
      last_name
    )
  `,
    )
    .in('employee_id', employeeIds)
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch shifts: ${error.message}`);
  }

  return data || [];
};

export async function getUnassignedShiftsByCompanyAndDateRange(
  company_id: string,
  startISO: string,
  endISO: string,
) {
  const { data, error } = await supabase
    .from('shifts')
    .select('id, time_start, time_end, role_tag')
    .eq('company_id', company_id)
    .is('employee_id', null)
    .gte('time_start', startISO)
    .lte('time_start', endISO)
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch unassigned shifts: ${error.message}`);
  }

  return data || [];
}

export const updateShiftEmployee = async (
  shiftId: number,
  employeeId: string,
) => {
  const { error } = await supabase
    .from('shifts')
    .update({ employee_id: employeeId })
    .eq('id', shiftId);

  if (error) {
    console.error(`Failed to assign shift ${shiftId}:`, error);
    throw error;
  }
};

export const getAssignedShiftsByCompany = async (companyId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('id, employee_id, time_start, time_end')
    .eq('company_id', companyId)
    .not('employee_id', 'is', null);

  if (error) {
    console.error('Supabase error fetching shifts:', error);
    return [];
  }

  return data || [];
};

export const updateShiftTradingStatus = async (
  shiftId: string,
  isTrading: boolean,
) => {
  const { error } = await supabase
    .from('shifts')
    .update({ is_trading: isTrading })
    .eq('id', shiftId);

  if (error) {
    throw new Error(`Error: Shift trading status could not be updated`);
  }
};

export const getShiftWithTradingStatus = async (shiftId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('id, is_trading, company_id')
    .eq('id', shiftId)
    .single();

  if (error) {
    throw new Error('Shift not found');
  }

  return data;
};

export const cancelShiftPost = async (shiftId: string, userId: string) => {
  const { data: shifts, error: fetchError } = await supabase
    .from('shifts')
    .select('is_trading, previous_shift_owner')
    .eq('id', shiftId)
    .or(`employee_id.eq.${userId},previous_shift_owner.eq.${userId}`);

  if (fetchError) {
    if (fetchError.code === 'PGRST116') {
      throw new Error(
        'Shift not found or you do not have permission to cancel this post',
      );
    }
    throw new Error(
      `Error: Shift could not be fetched - ${fetchError.message}`,
    );
  }

  if (!shifts || shifts.length === 0) {
    throw new Error(
      'Shift not found or you do not have permission to cancel this post',
    );
  }

  const currentShift = shifts[0];

  const updateData: { is_trading?: boolean; previous_shift_owner?: null } = {};

  if (currentShift.is_trading === true) {
    updateData.is_trading = false;
  } else if (
    currentShift.is_trading === false &&
    currentShift.previous_shift_owner !== null
  ) {
    updateData.previous_shift_owner = null;
  }

  if (Object.keys(updateData).length === 0) {
    return currentShift;
  }

  const { data, error } = await supabase
    .from('shifts')
    .update(updateData)
    .eq('id', shiftId)
    .select();

  if (error) {
    throw new Error(`Error: Shift could not be cancelled - ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error('Shift not found or already cancelled');
  }

  return data[0];
};

export const cancelRelatedTrades = async (shiftId: string) => {
  const { error: rejectOtherTradesError } = await supabase
    .from('trades')
    .update({
      owner_review_status: 'rejected',
      manager_review_status: 'cancelled',
    })
    .or(`posted_shift_id.eq.${shiftId},offered_shift_id.eq.${shiftId}`)
    .not('manager_review_status', 'in', '(approved,rejected)');

  if (rejectOtherTradesError) {
    throw new Error(
      `Failed to reject other trades: ${rejectOtherTradesError.message}`,
    );
  }
};

export const getPostedShiftsByEmployee = async (employeeId: string) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('employee_id', employeeId)
    .eq('status', 'scheduled')
    .eq('is_trading', true)
    .order('time_start', { ascending: true });

  if (error) throw new Error(`Error fetching posted shifts: ${error.message}`);

  const { data: previousOwnerData, error: previousOwnerError } = await supabase
    .from('shifts')
    .select('*')
    .eq('previous_shift_owner', employeeId)
    .eq('status', 'scheduled')
    .order('time_start', { ascending: true });

  if (previousOwnerError)
    throw new Error(
      `Error fetching previous owner shifts: ${previousOwnerError.message}`,
    );

  const allShifts = [...(data || []), ...(previousOwnerData || [])];
  const uniqueShifts = Array.from(
    new Map(allShifts.map((shift) => [shift.id, shift])).values(),
  );

  return uniqueShifts.sort(
    (a, b) =>
      new Date(a.time_start).getTime() - new Date(b.time_start).getTime(),
  );
};

export const getAcceptedTradesByShift = async (shiftId: number) => {
  const { data } = await supabase
    .from('trades')
    .select('owner_review_status, manager_review_status')
    .eq('posted_shift_id', shiftId)
    .eq('owner_review_status', 'accepted');

  return data || [];
};

export const getAvailableShiftsForEmployee = async (
  employeeId: string,
  companyId: string,
) => {
  const { data, error } = await supabase
    .from('shifts')
    .select('id')
    .neq('employee_id', employeeId)
    .eq('company_id', companyId)
    .eq('status', 'scheduled')
    .eq('is_trading', true)
    .order('time_start', { ascending: true });

  if (error) {
    throw new Error(`Error fetching available shifts: ${error.message}`);
  }

  return data || [];
};

export const checkExistingTradeOffer = async (
  postedShiftId: number,
  offeredShiftId: number,
  offeringEmployeeId: string,
) => {
  const { data, error } = await supabase
    .from('trades')
    .select('id')
    .eq('posted_shift_id', postedShiftId)
    .eq('offered_shift_id', offeredShiftId)
    .eq('offering_employee_id', offeringEmployeeId)
    .eq('owner_review_status', 'pending')
    .maybeSingle();

  if (error) {
    throw new Error(`Error checking existing trades: ${error.message}`);
  }

  return data;
};

export const insertTradeOffer = async (
  postedShiftId: number,
  offeredShiftId: number,
  companyId: string,
  shiftOwnerId: string,
  offeringEmployeeId: string,
  notes: string,
  shiftStartDate: Date,
) => {
  const { data, error } = await supabase
    .from('trades')
    .insert({
      posted_shift_id: postedShiftId,
      offered_shift_id: offeredShiftId,
      company_id: companyId,
      shift_owner_id: shiftOwnerId,
      offering_employee_id: offeringEmployeeId,
      notes,
      reviewed_by: null,
      owner_review_status: 'pending',
      shift_start_date: shiftStartDate,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Error creating trade offer: ${error.message}`);
  }

  return data;
};

export const getTradeRequestsByCompany = async (companyId: string) => {
  const { data, error } = await supabase
    .from('trades')
    .select('*')
    .eq('company_id', companyId)
    .eq('owner_review_status', 'accepted')
    .eq('manager_review_status', 'pending')
    .order('shift_start_date', { ascending: true });

  if (error) {
    throw new Error(
      `Error fetching trade requests for company ${companyId}: ${error.message}`,
    );
  }

  return data || [];
};

export const getEmployeeProfile = async (employeeId: string) => {
  const { data } = await supabase
    .from('profiles')
    .select('first_name, last_name')
    .eq('id', employeeId)
    .single();

  return data;
};

export const getPendingTradeOffersByShift = async (shiftId: string) => {
  const { data, error } = await supabase
    .from('trades')
    .select('*')
    .eq('posted_shift_id', shiftId)
    .or('owner_review_status.eq.pending,owner_review_status.eq.accepted')
    .order('shift_start_date', { ascending: true });

  if (error) {
    throw new Error(
      `Error fetching trade offers for shift ${shiftId}: ${error.message}`,
    );
  }

  return data || [];
};

export const getTradeOfferWithShiftOwner = async (tradeOfferId: string) => {
  const { data, error } = await supabase
    .from('trades')
    .select('*, posted_shift:shifts!posted_shift_id(employee_id)')
    .eq('id', tradeOfferId)
    .single();

  if (error || !data) {
    throw new Error('Trade offer not found');
  }

  return data;
};

export const cancelPreviousAcceptedTrades = async (
  postedShiftId: number,
  currentTradeId: string,
) => {
  const { error } = await supabase
    .from('trades')
    .update({
      owner_review_status: 'rejected',
      manager_review_status: 'cancelled',
    })
    .eq('posted_shift_id', postedShiftId)
    .eq('owner_review_status', 'accepted')
    .neq('id', currentTradeId);

  if (error) {
    console.error('Error cancelling previous accepted trades:', error);
  }
};

export const updateTradeOwnerResponse = async (
  tradeOfferId: string,
  action: 'accepted' | 'rejected',
) => {
  const { data, error } = await supabase
    .from('trades')
    .update({
      owner_review_status: action,
      manager_review_status: 'pending',
    })
    .eq('id', tradeOfferId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to respond to offer: ${error.message}`);
  }

  return data;
};

export const getTradeRequestById = async (requestId: string) => {
  const { data, error } = await supabase
    .from('trades')
    .select('*')
    .eq('id', requestId)
    .single();

  if (error || !data) {
    throw new Error('Trade request not found');
  }

  return data;
};

export const approveTradeRequest = async (
  requestId: string,
  managerId: string,
) => {
  const { data: trade, error: tradeError } = await supabase
    .from('trades')
    .select('*')
    .eq('id', requestId)
    .single();

  if (tradeError) {
    throw new Error(`Failed to fetch trade: ${tradeError.message}`);
  }

  const { error: updateTradeError } = await supabase
    .from('trades')
    .update({
      manager_review_status: 'approved',
      reviewed_by: managerId,
    })
    .eq('id', requestId);

  if (updateTradeError) {
    throw new Error(`Failed to approve trade: ${updateTradeError.message}`);
  }

  const { error: updateShiftError } = await supabase
    .from('shifts')
    .update({
      is_trading: false,
      previous_shift_owner: trade.shift_owner_id,
    })
    .eq('id', trade.posted_shift_id);

  if (updateShiftError) {
    throw new Error(`Failed to update shift: ${updateShiftError.message}`);
  }

  const { error: rejectOtherTradesError } = await supabase
    .from('trades')
    .update({
      owner_review_status: 'rejected',
    })
    .eq('posted_shift_id', trade.posted_shift_id)
    .neq('id', requestId);

  if (rejectOtherTradesError) {
    throw new Error(
      `Failed to reject other trades: ${rejectOtherTradesError.message}`,
    );
  }
};
export const swapShiftEmployees = async (
  postedShiftId: number,
  offeredShiftId: number,
  offeringEmployeeId: string,
  shiftOwnerId: string,
) => {
  const { error: postedShiftError } = await supabase
    .from('shifts')
    .update({
      employee_id: offeringEmployeeId,
    })
    .eq('id', postedShiftId);

  if (postedShiftError) {
    throw new Error(
      `Failed to update posted shift: ${postedShiftError.message}`,
    );
  }

  const { error: offeredShiftError } = await supabase
    .from('shifts')
    .update({
      employee_id: shiftOwnerId,
    })
    .eq('id', offeredShiftId);

  if (offeredShiftError) {
    throw new Error(
      `Failed to update offered shift: ${offeredShiftError.message}`,
    );
  }
};

export const rejectTradeRequest = async (
  requestId: string,
  managerId: string,
  reason?: string,
) => {
  const { data, error } = await supabase
    .from('trades')
    .update({
      manager_review_status: 'rejected',
      reviewed_by: managerId,
      rejection_reason: reason,
    })
    .eq('id', requestId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to reject trade: ${error.message}`);
  }

  return data;
};

export const getOutgoingTradesByEmployee = async (employeeId: string) => {
  const { data, error } = await supabase
    .from('trades')
    .select(
      `
    *,
    posted_shift:shifts!trades_posted_shift_id_fkey(*),
    offered_shift:shifts!trades_offered_shift_id_fkey(*),
    shift_owner:profiles!trades_shift_owner_id_fkey(first_name, last_name)
  `,
    )
    .eq('offering_employee_id', employeeId)
    .order('shift_start_date', { ascending: true });

  if (error) {
    throw new Error(`Error fetching outgoing trades: ${error.message}`);
  }

  return data || [];
};

export const cancelTradeOffer = async (
  tradeRequestId: string,
  userId: string,
) => {
  const { data, error } = await supabase
    .from('trades')
    .delete()
    .eq('id', tradeRequestId)
    .eq('offering_employee_id', userId)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error(
        'Trade request not found or you do not have permission to cancel this offer',
      );
    }
    throw new Error(
      `Error: Trade offer could not be cancelled - ${error.message}`,
    );
  }

  if (!data) {
    throw new Error('Trade request not found or already cancelled');
  }

  return data;
};

export const updateShift = async (
  shiftId: number,
  updates: {
    time_start?: Date;
    time_end?: Date;
    location?: string;
    role_tag?: string;
    status?: 'scheduled' | 'active' | 'completed' | 'cancelled';
    employee_id?: string | null;
  },
) => {
  const { data, error } = await supabase
    .from('shifts')
    .update(updates)
    .eq('id', shiftId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update shift: ${error.message}`);
  }

  return data;
};

// Deletes a shift with automatic cleanup of roster references and trades
// Can be called with just shiftId (auto-detects roster) or with explicit rosterId
export const deleteShift = async (
  shiftId: number,
  options?: { rosterId?: string; cancelTrades?: boolean },
) => {
  const shiftIdNum = Number(shiftId);

  // Determine the roster ID - either provided explicitly or fetch it
  let rosterId = options?.rosterId;

  if (!rosterId) {
    const { data: shiftData, error: shiftError } = await supabase
      .from('shifts')
      .select('roster_id')
      .eq('id', shiftIdNum)
      .single();

    if (shiftError) {
      throw new Error(`Failed to fetch shift: ${shiftError.message}`);
    }

    rosterId = shiftData?.roster_id;
  }

  // If the shift belongs to a roster, remove it from the roster's shifts array
  if (rosterId) {
    const { data: rosterData, error: rosterError } = await supabase
      .from('rosters')
      .select('shifts')
      .eq('id', rosterId)
      .single();

    if (rosterError) {
      throw new Error(`Failed to fetch roster: ${rosterError.message}`);
    }

    // Remove this shift ID from the roster's shifts array
    const updatedShifts = rosterData.shifts.filter(
      (id: number) => id !== shiftIdNum,
    );

    const { error: updateError } = await supabase
      .from('rosters')
      .update({ shifts: updatedShifts })
      .eq('id', rosterId);

    if (updateError) {
      throw new Error(`Failed to update roster: ${updateError.message}`);
    }
  }

  // Cancel any related trades if requested
  if (options?.cancelTrades) {
    const { data: tradeData, error: tradeError } = await supabase
      .from('trades')
      .select('id')
      .eq('posted_shift_id', shiftIdNum);

    if (!tradeError && tradeData) {
      await Promise.all(
        tradeData.map(async (trade) => {
          await supabase
            .from('trades')
            .update({
              manager_review_status: 'rejected',
              owner_review_status: 'rejected',
            })
            .eq('id', trade.id);
        }),
      );
    }
  }

  // Now delete the shift
  const { error } = await supabase.from('shifts').delete().eq('id', shiftIdNum);

  if (error) {
    throw new Error(`Failed to delete shift: ${error.message}`);
  }
};
