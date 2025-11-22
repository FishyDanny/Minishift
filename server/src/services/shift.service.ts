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
  getShiftsByEmployeeIds,
  getUnassignedShiftsByCompanyAndDateRange,
  updateShiftEmployee,
  getAssignedShiftsByCompany,
  getScheduledShiftsByEmployee,
  getUserCompanyId,
  getShiftsByCompany,
  searchEmployeesByFirstName,
  updateShiftTradingStatus,
  getShiftWithTradingStatus,
  cancelShiftPost,
  cancelRelatedTrades,
  getPostedShiftsByEmployee,
  getAcceptedTradesByShift,
  getAvailableShiftsForEmployee,
  checkExistingTradeOffer,
  insertTradeOffer,
  getTradeRequestsByCompany,
  getEmployeeProfile,
  getPendingTradeOffersByShift,
  getTradeOfferWithShiftOwner,
  cancelPreviousAcceptedTrades,
  updateTradeOwnerResponse,
  getTradeRequestById,
  approveTradeRequest,
  swapShiftEmployees,
  rejectTradeRequest,
  getOutgoingTradesByEmployee,
  cancelTradeOffer,
  createShiftNoRoster,
  patchRosterToShifts,
  updateShift,
  deleteShift,
} from '../data-access/shift.repository';
import { ShiftAssignment } from '../../../shared/types/shift.types';
import { Role } from '../../../shared/types';

export class ShiftService {
  static async getShiftsByEmployee(employeeId: string): Promise<Shift[]> {
    const data = await getScheduledShiftsByEmployee(employeeId);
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
    role: Role,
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
      role as Role,
      roster as number,
      userId as string,
      companyId as string,
      isOvernight as boolean,
    );
  }

  static async createShiftNoRoster(
    shiftStart: Date,
    shiftEnd: Date,
    role: Role,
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

    return await createShiftNoRoster(
      shiftStart as Date,
      shiftEnd as Date,
      role as Role,
      userId as string,
      companyId as string,
      isOvernight as boolean,
    );
  }

  static async patchRosterToShifts(shiftId: string, rosterId: string) {
    return await patchRosterToShifts(shiftId as string, rosterId as string);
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

  static async getShiftsByDepartment(employeeId: string): Promise<Shift[]> {
    const companyId = await getUserCompanyId(employeeId);
    const data = await getShiftsByCompany(companyId);
    return data || [];
  }

  static async getShiftsByEmployeeFirstName(
    employeeId: string,
    searchName: string,
  ): Promise<Shift[]> {
    const companyId = await getUserCompanyId(employeeId);
    const employees = await searchEmployeesByFirstName(companyId, searchName);

    if (!employees || employees.length === 0) {
      return [];
    }

    const employeeIds = employees.map((emp) => emp.id);
    return await getShiftsByEmployeeIds(employeeIds);
  }

  /**
   * Get all unassigned shifts for a specific month and company
   * Adjusted to account for client timezone offset
   */
  static async getUnassignedShiftsForMonth(
    company_id: string,
    month: number,
    year: number,
    timezoneOffset: number = 0,
  ) {
    let startDate: Date;
    let endDate: Date;

    if (timezoneOffset < 0) {
      // Timezone ahead of UTC: adjust from previous month
      const hoursOffset = 24 - timezoneOffset;
      startDate = new Date(Date.UTC(year, month - 1, 0, hoursOffset, 0, 0, 0));
      endDate = new Date(
        Date.UTC(year, month, 1, hoursOffset - 1, 59, 59, 999),
      );
    } else {
      // Timezone behind UTC: adjust from current month
      const hoursOffset = timezoneOffset;
      startDate = new Date(Date.UTC(year, month - 1, 1, hoursOffset, 0, 0, 0));
      endDate = new Date(
        Date.UTC(year, month, 1, hoursOffset - 1, 59, 59, 999),
      );
    }

    const startISO = startDate.toISOString();
    const endISO = endDate.toISOString();

    const data = await getUnassignedShiftsByCompanyAndDateRange(
      company_id,
      startISO,
      endISO,
    );

    // Return shifts with role_tag
    return data.map((shift) => ({
      id: shift.id,
      start: shift.time_start,
      end: shift.time_end,
      role_tag: shift.role_tag,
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
   * Adjusted to account for client timezone offset
   */
  static async getExistingShiftsForScheduling(
    company_id: string,
    month: number,
    year: number,
    timezoneOffset: number = 0,
  ): Promise<ShiftAssignment[]> {
    try {
      // Get ALL assigned shifts for the company
      const allAssignedShifts = await getAssignedShiftsByCompany(company_id);

      // Check if we got any data at all
      if (!allAssignedShifts || allAssignedShifts.length === 0) {
        return []; // Expected on first run
      }

      // Filter to relevant date range
      let startDate: Date;
      let endDate: Date;

      if (timezoneOffset < 0) {
        // Timezone ahead of UTC: adjust from previous month
        const hoursOffset = 24 - timezoneOffset;
        startDate = new Date(
          Date.UTC(year, month - 1, 0, hoursOffset, 0, 0, 0),
        );
        endDate = new Date(
          Date.UTC(year, month, 1, hoursOffset - 1, 59, 59, 999),
        );
      } else {
        // Timezone behind UTC: adjust from current month
        const hoursOffset = timezoneOffset;
        startDate = new Date(
          Date.UTC(year, month - 1, 1, hoursOffset, 0, 0, 0),
        );
        endDate = new Date(
          Date.UTC(year, month, 1, hoursOffset - 1, 59, 59, 999),
        );
      }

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
      throw new Error(
        `Failed to get existing shifts for scheduling: ${(error as Error).message}`,
      );
    }
  }

  static async postShift(shiftId: string) {
    const shift = await getShiftWithTradingStatus(shiftId);

    if (shift.is_trading) {
      throw new Error('Shift already posted for trade');
    }

    await updateShiftTradingStatus(shiftId, true);
  }

  // Delete a shift from a roster (used in assign shift page)
  // Includes trade cancellation for roster management operations
  static async deleteShiftFromRoster(id: string, rosterId: string) {
    await deleteShift(Number(id), { rosterId, cancelTrades: true });
  }

  static async cancelPostShift(shiftId: string, userId: string) {
    const data = await cancelShiftPost(shiftId, userId);
    await cancelRelatedTrades(shiftId);
    return data;
  }

  static async getPostedShiftsByEmployee(
    employeeId: string,
  ): Promise<MyPostedShift[]> {
    const data = await getPostedShiftsByEmployee(employeeId);
    if (!data) return [];

    const postedShifts = await Promise.all(
      data.map(async (shift) => {
        const offers = await this.getTradeOffersByShift(shift.id);
        const currShift = await getShiftById(shift.id);
        const acceptedTrades = await getAcceptedTradesByShift(shift.id);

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
    const data = await getAvailableShiftsForEmployee(employeeId, companyId);
    if (!data || data.length === 0) return [];

    const availableShifts = await Promise.all(
      data.map(async (shift) => {
        const fullShift = await getShiftById(shift.id);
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
    const existingTrade = await checkExistingTradeOffer(
      posted_shift_id,
      offered_shift_id,
      offering_employee_id,
    );

    if (existingTrade) {
      throw new Error('A trade offer already exists for these shifts');
    }

    const data = await insertTradeOffer(
      posted_shift_id,
      offered_shift_id,
      company_id,
      shift_owner_id,
      offering_employee_id,
      notes,
      shift_start_date,
    );

    return data;
  }

  static async getTradeRequestsByCompany(
    companyId: string,
  ): Promise<TradeRequest[]> {
    const data = await getTradeRequestsByCompany(companyId);
    if (!data || data.length === 0) return [];

    const tradeRequests = await Promise.all(
      data.map(async (trade) => {
        const postedShift = await getShiftById(trade.posted_shift_id);
        const offeredShift = await getShiftById(trade.offered_shift_id);
        const requesterData = await getEmployeeProfile(
          trade.offering_employee_id,
        );
        const targetData = await getEmployeeProfile(trade.shift_owner_id);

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
    const data = await getPendingTradeOffersByShift(shiftId);
    if (!data || data.length === 0) {
      return [];
    }

    const tradeOffers = await Promise.all(
      data.map(async (trade) => {
        try {
          const offeredShift = await getShiftById(trade.offered_shift_id);
          const employeeData = await getEmployeeProfile(
            trade.offering_employee_id,
          );

          return {
            offer_id: trade.id.toString(),
            offering_employee_id: trade.offering_employee_id,
            offering_employee: employeeData,
            offered_shift: offeredShift,
            notes: trade.notes || '',
            owner_review_status: trade.owner_review_status,
            manager_review_status: trade.manager_review_status,
            rejection_reason: trade.rejection_reason,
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
    const trade = await getTradeOfferWithShiftOwner(tradeOfferId);

    if (trade.posted_shift?.employee_id !== userId) {
      throw new Error('You do not have permission to respond to this offer');
    }

    if (trade.owner_review_status !== 'pending') {
      throw new Error('This offer has already been responded to');
    }

    if (action === 'accepted') {
      await cancelPreviousAcceptedTrades(trade.posted_shift_id, tradeOfferId);
    }

    const data = await updateTradeOwnerResponse(tradeOfferId, action);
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
    const trade = await getTradeRequestById(requestId);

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
      await approveTradeRequest(requestId, managerId);
      await swapShiftEmployees(
        trade.posted_shift_id,
        trade.offered_shift_id,
        trade.offering_employee_id,
        trade.shift_owner_id,
      );

      return {
        trade_id: requestId,
        status: 'approved',
        shifts_swapped: true,
      };
    } else if (action === 'reject') {
      const data = await rejectTradeRequest(requestId, managerId, reason);
      return data;
    } else {
      throw new Error('Invalid action. Must be "approve" or "reject"');
    }
  }

  static async getMyOutgoingTrades(
    employeeId: string,
  ): Promise<TradeRequest[]> {
    const data = await getOutgoingTradesByEmployee(employeeId);
    if (!data || data.length === 0) return [];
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

  static async cancelTradeOffer(tradeRequestId: string, userId: string) {
    const tradeRequest = await getTradeRequestById(tradeRequestId);

    if (!tradeRequest) {
      throw new Error('Trade request not found');
    }

    if (tradeRequest.offering_employee_id !== userId) {
      throw new Error(
        'Unauthorized: You can only cancel your own trade offers',
      );
    }

    const data = await cancelTradeOffer(tradeRequestId, userId);
    return data;
  }

  static async updateShift(
    shiftId: number,
    updates: {
      time_start?: Date;
      time_end?: Date;
      location?: string;
      role_tag?: string;
      status?: 'scheduled' | 'active' | 'completed' | 'cancelled';
      employee_id?: string | null;
    },
  ) {
    return await updateShift(shiftId, updates);
  }

  // Cancel/delete a shift from the calendar
  // Automatically handles: trade cancellation, roster cleanup (if applicable), and deletion
  static async cancelShift(shiftId: number) {
    // Cancel any related trades first
    await cancelRelatedTrades(shiftId.toString());
    // Then delete the shift (automatically cleans up roster if needed)
    await deleteShift(shiftId);
  }
}
