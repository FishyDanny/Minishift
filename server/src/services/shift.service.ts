import { supabase } from '../utils/database';
import {
  MyPostedShift,
  Shift,
  TradeOffer,
  TradeRequest,
} from '../../../shared/types/shift.types';
import {
  getShiftById,
  createShift,
  assignShift,
  getShiftsByEmployee,
  getUserCompanyId,
  getShiftsByCompany,
  searchEmployeesByFirstName,
  getShiftsByEmployeeIds,
  getUnassignedShiftsByCompanyAndDateRange,
  updateShiftEmployee,
  getAssignedShiftsByCompany,
} from '../data-access/shift.repository';
import { ShiftAssignment } from '../../../shared/types/shift.types';

export class ShiftService {
  static async getShiftsByEmployee(employeeId: string): Promise<Shift[]> {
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

    if (!data) return [];

    return data.map((shift) => ({
      id: shift.id.toString(),
      employee_id: shift.employee_id,
      company_id: shift.company_id,
      time_start: new Date(shift.time_start),
      time_end: new Date(shift.time_end),
      location: shift.location,
      role_tag: shift.role_tag,
      status: shift.status,
      created_at: shift.created_at,
      employee: shift.employee || {
        first_name: 'Unassigned',
        last_name: '',
      },
      is_trading: shift.is_trading,
    }));
  }

  static async getShiftById(shiftId: number) {
    return await getShiftById(shiftId);
  }

  static async createShift(
    shiftStart: Date,
    shiftEnd: Date,
    role: Enumerator,
    roster: number,
    userId: string,
    companyId: string,
  ) {
    const start = new Date(shiftStart);
    const end = new Date(shiftEnd);
    let isOvernight = false;
    // If it's an overnight shift change the date.
    if (start.getHours() >= 12 && end.getHours() < 12) {
      isOvernight = true;
    }

    return await createShift(
      shiftStart as Date,
      shiftEnd as Date,
      role as Enumerator,
      roster as number,
      userId as string,
      companyId as string,
      isOvernight as boolean,
    );
  }

  static async assignShift(newShift: Shift, employeeId: string) {
    const overlapping: boolean = await this.checkShiftOverlap(
      newShift,
      employeeId,
    );
    if (overlapping) {
      throw new Error(
        `Employee with id: ${employeeId}, already has a shift assigned at this time.`,
      );
    }
    return await assignShift(newShift, employeeId);
  }

  static async checkShiftOverlap(
    newShift: Shift,
    employeeId: string,
  ): Promise<boolean> {
    const existingShifts: Shift[] = await this.getShiftsByEmployee(employeeId);
    const newStart = new Date(newShift.time_start).getTime();
    const newEnd = new Date(newShift.time_end).getTime();
    return existingShifts.some((s) => {
      const existingStart = new Date(s.time_start).getTime();
      const existingEnd = new Date(s.time_end).getTime();
      return newStart < existingEnd && newEnd > existingStart;
    });
  }

  // !TODO: change this to get shifts by department (SPRINT 2)
  static async getShiftsByDepartment(employeeId: string): Promise<Shift[]> {
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', employeeId)
      .single();

    if (userError || !userData) {
      throw new Error('Failed to fetch user company information');
    }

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
      .eq('company_id', userData.company_id)
      .order('time_start', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch department shifts: ${error.message}`);
    }

    return data || [];
  }

  static async getShiftsByEmployeeFirstName(
    employeeId: string,
    searchName: string,
  ): Promise<Shift[]> {
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', employeeId)
      .single();
    if (userError || !userData) {
      throw new Error('Failed to fetch user company information');
    }

    const { data: employees, error: employeeError } = await supabase
      .from('profiles')
      .select('id')
      .eq('company_id', userData.company_id)
      .ilike('first_name', `%${searchName}%`);

    if (employeeError) {
      throw new Error(`Failed to search employees: ${employeeError.message}`);
    }

    if (!employees || employees.length === 0) {
      return [];
    }

    const employeeIds = employees.map((emp) => emp.id);
    return await getShiftsByEmployeeIds(employeeIds);
  }

  /**
   * Get all unassigned shifts for a specific month and company
   */
  static async getUnassignedShiftsForMonth(
    company_id: string,
    month: number,
    year: number,
  ) {
    // Calculate start and end dates for the month in ISO format
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    // Convert to ISO strings for Supabase query
    const startISO = startDate.toISOString();
    const endISO = endDate.toISOString();

    const data = await getUnassignedShiftsByCompanyAndDateRange(
      company_id,
      startISO,
      endISO,
    );

    // Return shifts without converting dates (keep as ISO strings)
    return data.map((shift) => ({
      id: shift.id,
      start: shift.time_start,
      end: shift.time_end,
    }));
  }

  /**
   * Bulk assign shifts to employees
   * @param assignments Array of shift and employee ID pairs
   */
  static async bulkAssignShifts(
    assignments: { shift_id: number; employee_id: string }[],
  ): Promise<void> {
    try {
      // Update each shift with its assigned employee
      const updates = assignments.map(async (assignment) => {
        await updateShiftEmployee(assignment.shift_id, assignment.employee_id);
      });

      await Promise.all(updates);
    } catch (error) {
      throw new Error(
        `Failed to bulk assign shifts: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Get existing assigned shifts for scheduling
   * Includes shifts from the current month and adjacent months (for rest period checking)
   */
  static async getExistingShiftsForScheduling(
    company_id: string,
    month: number,
    year: number,
  ): Promise<ShiftAssignment[]> {
    try {
      // Get ALL assigned shifts for the company
      const allAssignedShifts = await getAssignedShiftsByCompany(company_id);

      // Check if we got any data at all
      if (!allAssignedShifts || allAssignedShifts.length === 0) {
        return []; // Expected on first run
      }

      // Filter to relevant date range
      const startDate = new Date(year, month - 1, 0, 0, 0, 0); // Last day of previous month
      const endDate = new Date(year, month, 1, 23, 59, 59); // First day of next month (end of day)

      const relevantShifts = allAssignedShifts.filter((shift) => {
        const shiftDate = new Date(shift.time_start);
        return shiftDate >= startDate && shiftDate <= endDate;
      });

      // Transform to expected format
      return relevantShifts.map((shift) => ({
        id: shift.id,
        employee_id: shift.employee_id,
        start: shift.time_start,
        end: shift.time_end,
      }));
    } catch (error) {
      console.error(
        'Unexpected error in getExistingShiftsForScheduling:',
        error,
      );
      return [];
    }
  }

  static async postShift(shiftId: string) {
    const { data: shift, error: fetchError } = await supabase
      .from('shifts')
      .select('id, is_trading, company_id')
      .eq('id', shiftId)
      .single();

    if (fetchError) {
      throw new Error('Shift not found');
    }

    if (shift.is_trading) {
      throw new Error('Shift already posted for trade');
    }

    const { error } = await supabase
      .from('shifts')
      .update({ is_trading: true })
      .eq('id', shiftId);

    if (error) {
      throw new Error(`Error: Shift could not be posted`);
    }
  }

  static async cancelPostShift(shiftId: string, userId: string) {
    const { data, error } = await supabase
      .from('shifts')
      .update({ is_trading: false })
      .eq('id', shiftId)
      .eq('employee_id', userId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error(
          'Shift not found or you do not have permission to cancel this post',
        );
      }
      throw new Error(`Error: Shift could not be cancelled - ${error.message}`);
    }

    if (!data) {
      throw new Error('Shift not found or already cancelled');
    }

    const { error: tradesError } = await supabase
      .from('trades')
      .update({
        owner_review_status: 'rejected',
        manager_review_status: 'cancelled',
      })
      .eq('posted_shift_id', shiftId);

    if (tradesError) {
      console.error('Error updating related trades:', tradesError);
    }

    return data;
  }

  static async getPostedShiftsByEmployee(
    employeeId: string,
  ): Promise<MyPostedShift[]> {
    const { data, error } = await supabase
      .from('shifts')
      .select('*')
      .eq('employee_id', employeeId)
      .eq('status', 'scheduled')
      .eq('is_trading', true)
      .order('time_start', { ascending: true });

    if (error)
      throw new Error(`Error fetching posted shifts: ${error.message}`);
    if (!data) return [];

    const postedShifts = await Promise.all(
      data.map(async (shift) => {
        const offers = await this.getTradeOffersByShift(shift.id);
        const currShift = await this.getShiftById(shift.id);

        const { data: acceptedTrades } = await supabase
          .from('trades')
          .select('owner_review_status, manager_review_status')
          .eq('posted_shift_id', shift.id)
          .eq('owner_review_status', 'accepted');

        const hasAcceptedOffer = acceptedTrades && acceptedTrades.length > 0;
        const managerApprovedOffer =
          acceptedTrades && acceptedTrades.length > 0
            ? acceptedTrades[0].manager_review_status
            : null;

        return {
          shift_id: shift.id.toString(),
          shift: currShift,
          offers,
          posted_at: new Date(),
          accepted_offer: hasAcceptedOffer,
          manager_reviewed_offer: managerApprovedOffer,
        } as MyPostedShift;
      }),
    );

    return postedShifts;
  }

  static async getAvailableShifts(
    employeeId: string,
    companyId: string,
  ): Promise<Shift[]> {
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

    if (!data || data.length === 0) return [];

    const availableShifts = await Promise.all(
      data.map(async (shift) => {
        const fullShift = await this.getShiftById(shift.id);
        return fullShift;
      }),
    );
    return availableShifts;
  }
  static async createTradeOffer(
    posted_shift_id: number,
    offered_shift_id: number,
    company_id: string,
    shift_owner_id: string,
    offering_employee_id: string,
    notes: string,
    shift_start_date: Date,
  ): Promise<{
    id: string;
    posted_shift_id: number;
    offered_shift_id: number;
    company_id: string;
    shift_owner_id: string;
    offering_employee_id: string;
    owner_review_status: string;
    manager_review_status: string;
    notes: string | null;
    created_at: string;
    shift_start_date: string;
    reviewed_by: string | null;
    rejection_reason?: string | null;
  }> {
    const { data: existingTrade, error: checkError } = await supabase
      .from('trades')
      .select('id')
      .eq('posted_shift_id', posted_shift_id)
      .eq('offered_shift_id', offered_shift_id)
      .eq('offering_employee_id', offering_employee_id)
      .eq('owner_review_status', 'pending')
      .maybeSingle();

    if (checkError) {
      throw new Error(`Error checking existing trades: ${checkError.message}`);
    }

    if (existingTrade) {
      throw new Error('A trade offer already exists for these shifts');
    }

    const { data, error } = await supabase
      .from('trades')
      .insert({
        posted_shift_id,
        offered_shift_id,
        company_id,
        shift_owner_id,
        offering_employee_id,
        notes,
        reviewed_by: null,
        owner_review_status: 'pending',
        shift_start_date,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Error creating trade offer: ${error.message}`);
    }

    return data;
  }
  static async getTradeRequestsByCompany(
    companyId: string,
  ): Promise<TradeRequest[]> {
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

    if (!data || data.length === 0) return [];

    const tradeRequests = await Promise.all(
      data.map(async (trade) => {
        const postedShift = await this.getShiftById(trade.posted_shift_id);
        const offeredShift = await this.getShiftById(trade.offered_shift_id);

        const { data: requesterData } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', trade.offering_employee_id)
          .single();

        const { data: targetData } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', trade.shift_owner_id)
          .single();

        return {
          id: trade.id.toString(),
          posted_shift_id: trade.posted_shift_id.toString(),
          offered_shift_id: trade.offered_shift_id.toString(),
          requester_id: trade.offering_employee_id,
          requester: {
            first_name: requesterData?.first_name || 'Unknown',
            last_name: requesterData?.last_name || '',
          },
          owner_id: trade.shift_owner_id,
          owner: {
            first_name: targetData?.first_name || 'Unknown',
            last_name: targetData?.last_name || '',
          },
          posted_shift: postedShift,
          offered_shift: offeredShift,
          owner_review_status: trade.owner_review_status,
          manager_review_status: trade.manager_review_status,
          notes: trade.notes || '',
          created_at: trade.created_at,
        } as TradeRequest;
      }),
    );

    return tradeRequests;
  }

  static async getTradeOffersByShift(shiftId: string): Promise<TradeOffer[]> {
    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .eq('posted_shift_id', shiftId)
      .eq('owner_review_status', 'pending')
      .order('shift_start_date', { ascending: true });

    if (error) {
      throw new Error(
        `Error fetching trade offers for shift ${shiftId}: ${error.message}`,
      );
    }
    if (!data || data.length === 0) {
      return [];
    }

    const tradeOffers = await Promise.all(
      data.map(async (trade) => {
        try {
          const offeredShift = await this.getShiftById(trade.offered_shift_id);

          const { data: employeeData, error: employeeError } = await supabase
            .from('profiles')
            .select('first_name, last_name')
            .eq('id', trade.offering_employee_id)
            .single();

          if (employeeError) {
            console.error(
              `Error fetching employee ${trade.offering_employee_id}:`,
              employeeError,
            );
          }

          return {
            offer_id: trade.id.toString(),
            offering_employee_id: trade.offering_employee_id,
            offering_employee: employeeData,
            offered_shift: offeredShift,
            notes: trade.notes || '',
          } as TradeOffer;
        } catch (err) {
          console.error(`Error processing trade offer ${trade.id}:`, err);
          return null;
        }
      }),
    );

    return tradeOffers.filter((offer): offer is TradeOffer => offer !== null);
  }

  static async ownerRespondToOffer(
    tradeOfferId: string,
    userId: string,
    action: 'accepted' | 'rejected',
  ): Promise<{
    id: string;
    posted_shift_id: number;
    offered_shift_id: number;
    company_id: string;
    shift_owner_id: string;
    offering_employee_id: string;
    owner_review_status: 'pending' | 'accepted' | 'rejected';
    manager_review_status: 'pending' | 'approved' | 'rejected' | 'cancelled';
    notes: string | null;
    created_at: string;
    shift_start_date: string;
    reviewed_by: string | null;
    rejection_reason?: string | null;
  }> {
    const { data: trade, error: fetchError } = await supabase
      .from('trades')
      .select('*, posted_shift:shifts!posted_shift_id(employee_id)')
      .eq('id', tradeOfferId)
      .single();

    if (fetchError || !trade) {
      throw new Error('Trade offer not found');
    }

    if (trade.posted_shift?.employee_id !== userId) {
      throw new Error('You do not have permission to respond to this offer');
    }

    if (trade.owner_review_status !== 'pending') {
      throw new Error('This offer has already been responded to');
    }

    if (action === 'accepted') {
      const { error: cancelError } = await supabase
        .from('trades')
        .update({
          owner_review_status: 'rejected',
          manager_review_status: 'cancelled',
        })
        .eq('posted_shift_id', trade.posted_shift_id)
        .eq('owner_review_status', 'accepted')
        .neq('id', tradeOfferId);

      if (cancelError) {
        console.error(
          'Error cancelling previous accepted trades:',
          cancelError,
        );
      }
    }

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
  }

  static async managerRespondToTrade(
    requestId: string,
    managerId: string,
    action: string,
    reason?: string,
  ): Promise<{
    id?: string;
    trade_id?: string;
    status?: string;
    shifts_swapped?: boolean;
    posted_shift_id?: number;
    offered_shift_id?: number;
    company_id?: string;
    shift_owner_id?: string;
    offering_employee_id?: string;
    owner_review_status?: string;
    manager_review_status?: string;
    notes?: string | null;
    created_at?: string;
    shift_start_date?: string;
    reviewed_by?: string | null;
    rejection_reason?: string | null;
  }> {
    const { data: trade, error: fetchError } = await supabase
      .from('trades')
      .select('*')
      .eq('id', requestId)
      .single();

    if (fetchError || !trade) {
      throw new Error('Trade request not found');
    }

    if (trade.owner_review_status !== 'accepted') {
      throw new Error(
        'This trade has not been accepted by the shift owner yet',
      );
    }

    if (
      trade.manager_review_status === 'approved' ||
      trade.manager_review_status === 'rejected'
    ) {
      throw new Error('This trade request has already been reviewed');
    }

    if (action === 'approve') {
      const { error: tradeUpdateError } = await supabase
        .from('trades')
        .update({
          manager_review_status: 'approved',
          reviewed_by: managerId,
        })
        .eq('id', requestId);

      if (tradeUpdateError) {
        throw new Error(`Failed to approve trade: ${tradeUpdateError.message}`);
      }

      const { error: postedShiftError } = await supabase
        .from('shifts')
        .update({
          employee_id: trade.offering_employee_id,
        })
        .eq('id', trade.posted_shift_id);

      if (postedShiftError) {
        throw new Error(
          `Failed to update posted shift: ${postedShiftError.message}`,
        );
      }

      const { error: offeredShiftError } = await supabase
        .from('shifts')
        .update({
          employee_id: trade.shift_owner_id,
        })
        .eq('id', trade.offered_shift_id);

      if (offeredShiftError) {
        throw new Error(
          `Failed to update offered shift: ${offeredShiftError.message}`,
        );
      }

      return {
        trade_id: requestId,
        status: 'approved',
        shifts_swapped: true,
      };
    } else if (action === 'reject') {
      const { data, error: rejectError } = await supabase
        .from('trades')
        .update({
          manager_review_status: 'rejected',
          reviewed_by: managerId,
          rejection_reason: reason,
        })
        .eq('id', requestId)
        .select()
        .single();

      if (rejectError) {
        throw new Error(`Failed to reject trade: ${rejectError.message}`);
      }

      return data;
    } else {
      throw new Error('Invalid action. Must be "approve" or "reject"');
    }
  }

  static async getMyOutgoingTrades(
    employeeId: string,
  ): Promise<TradeRequest[]> {
    const { data, error } = await supabase
      .from('trades')
      .select(
        `
    *,
    posted_shift:shifts!posted_shift_id(*),
    offered_shift:shifts!offered_shift_id(*),
    shift_owner:profiles!shift_owner_id(first_name, last_name)
  `,
      )
      .eq('offering_employee_id', employeeId)
      .or('manager_review_status.eq.pending,owner_review_status.eq.pending')
      .order('shift_start_date', { ascending: true });

    if (error) {
      throw new Error(`Error fetching outgoing trades: ${error.message}`);
    }

    if (!data || data.length === 0) return [];

    // Map the data to TradeRequest format
    const outgoingTrades: TradeRequest[] = data.map((trade) => ({
      id: trade.id.toString(),
      posted_shift_id: trade.posted_shift_id.toString(),
      offered_shift_id: trade.offered_shift_id.toString(),
      requester_id: trade.offering_employee_id,
      requester: {
        first_name: 'You',
        last_name: '',
      },
      owner_id: trade.shift_owner_id,
      owner: {
        first_name: trade.shift_owner?.first_name || 'Unknown',
        last_name: trade.shift_owner?.last_name || '',
      },
      posted_shift: trade.posted_shift,
      offered_shift: trade.offered_shift,
      owner_review_status: trade.owner_review_status,
      manager_review_status: trade.manager_review_status,
      notes: trade.notes || '',
      created_at: trade.created_at,
      rejection_reason: trade.rejection_reason || '',
    }));

    return outgoingTrades;
  }
}
