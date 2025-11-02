import { supabase } from '../utils/database';
import { Shift } from '../models/shift.model';
import {
  getShiftById,
  createShift,
  assignShift,
} from '../data-access/shift.repository';

export class ShiftService {
  static async getShiftsByEmployee(employeeId: string): Promise<Shift[]> {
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
  }

  static async getShiftById(shiftId: number) {
    return await getShiftById(shiftId as number);
  }

  static async createShift(
    shiftStart: Date,
    shiftEnd: Date,
    role: Enumerator,
    roster: number,
    userId: string,
    companyId: string,
  ) {
    return await createShift(
      shiftStart as Date,
      shiftEnd as Date,
      role as Enumerator,
      roster as number,
      userId as string,
      companyId as string,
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
    // Get user's company id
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
    // First get the user's company_id
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', employeeId)
      .single();
    if (userError || !userData) {
      throw new Error('Failed to fetch user company information');
    }

    // Search for employees by first name in the same company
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

    // Get shifts for matching employees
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
  }

  tatic async postShift(shiftId: string) {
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
}
