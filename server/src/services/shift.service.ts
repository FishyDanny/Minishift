import { getCompanySettings } from '../data-access/settings.repository';
import { crossesLocalMidnight, localDateParts } from '../utils/timezone';
import {
  findOrCreateRosterForDate,
  updateRoster,
} from '../data-access/roster.repository';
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
import type { AuditActor } from '../../../shared/types/audit.types';
import { AuditService } from './audit.service';
import {
  AssignmentComplianceService,
  NonCompliantChangeError,
} from './assignment-compliance.service';

/** YYYY-MM-DD of an instant on the venue's clock. */
function localDateString(value: string | Date, timeZone: string): string {
  const { year, month, day } = localDateParts(value, timeZone);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** The ids a trade event needs, from a trade row. */
const tradeDetail = (trade: {
  posted_shift_id: number;
  offered_shift_id: number;
  shift_owner_id: string;
  offering_employee_id: string;
}) => ({
  postedShiftId: trade.posted_shift_id,
  offeredShiftId: trade.offered_shift_id,
  ownerId: trade.shift_owner_id,
  offeringEmployeeId: trade.offering_employee_id,
});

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
    roster: number | null,
    userId: string | null,
    companyId: string,
    actor: AuditActor | null = null,
  ) {
    // Whether a shift is overnight is a question about the venue's clock, not
    // the container's -- the same 22:00-06:00 shift crosses midnight in Sydney
    // and would not in UTC.
    const { timezone } = await getCompanySettings(companyId);
    const isOvernight = crossesLocalMidnight(shiftStart, shiftEnd, timezone);

    // A shift only appears on the roster page once a roster for its day lists
    // it. Without a roster given, it goes on the one for its local start date.
    const rosterId =
      roster ??
      (await findOrCreateRosterForDate(
        companyId,
        localDateString(shiftStart, timezone),
        userId,
      ));

    const shift = await createShift(
      shiftStart as Date,
      shiftEnd as Date,
      role,
      rosterId,
      userId,
      companyId,
      isOvernight,
    );
    await updateRoster(Number(shift.id), rosterId);
    await AuditService.shiftCreated(shift, rosterId, actor);
    return shift;
  }

  static async createShiftNoRoster(
    shiftStart: Date,
    shiftEnd: Date,
    role: Role,
    userId: string | null,
    companyId: string,
    actor: AuditActor | null = null,
  ) {
    const { timezone } = await getCompanySettings(companyId);
    const isOvernight = crossesLocalMidnight(shiftStart, shiftEnd, timezone);

    const shift = await createShiftNoRoster(
      shiftStart as Date,
      shiftEnd as Date,
      role,
      userId,
      companyId,
      isOvernight,
    );
    await AuditService.shiftCreated(shift, null, actor);
    return shift;
  }

  static async patchRosterToShifts(shiftId: string, rosterId: string) {
    return await patchRosterToShifts(shiftId as string, rosterId as string);
  }

  static async assignShift(
    newShift: Shift,
    employeeId: string,
    actor: AuditActor | null = null,
  ) {
    const overlapping: boolean = await this.checkShiftOverlap(
      newShift,
      employeeId,
    );
    if (overlapping) {
      throw new Error(
        `Employee with id: ${employeeId}, already has a shift assigned at this time.`,
      );
    }
    const assigned = await assignShift(newShift, employeeId);
    await AuditService.record({
      companyId: newShift.company_id,
      type: 'shift.assigned',
      actor,
      shiftId: newShift.id,
      subjectEmployeeId: employeeId,
      detail: {
        fromEmployeeId: newShift.employee_id || null,
        toEmployeeId: employeeId,
        start: new Date(newShift.time_start).toISOString(),
        end: new Date(newShift.time_end).toISOString(),
        source: 'assign',
      },
    });
    return assigned;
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
    actor: AuditActor | null = null,
  ): Promise<void> {
    const before = await AuditService.assigneesOf(
      assignments.map((a) => a.shift_id),
    );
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
    // One event per shift, after every update has succeeded.
    for (const a of assignments) {
      const was = before.get(String(a.shift_id));
      if (!was || was.employeeId === a.employee_id) continue;
      await AuditService.record({
        companyId: was.companyId,
        type: 'shift.assigned',
        actor,
        shiftId: a.shift_id,
        subjectEmployeeId: a.employee_id,
        detail: {
          fromEmployeeId: was.employeeId,
          toEmployeeId: a.employee_id,
          source: actor?.kind === 'solver' ? 'solver' : 'bulk',
        },
      });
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

  static async postShift(shiftId: string, actor: AuditActor | null = null) {
    const shift = await getShiftWithTradingStatus(shiftId);

    if (shift.is_trading) {
      throw new Error('Shift already posted for trade');
    }

    await updateShiftTradingStatus(shiftId, true);
    await AuditService.record({
      companyId: shift.company_id,
      type: 'trade.posted',
      actor,
      shiftId,
      subjectEmployeeId: actor?.profileId ?? null,
    });
  }

  /**
   * Delete a shift with automatic cleanup
   * Handles: trade cancellation, roster cleanup (if applicable), and deletion
   * Can be used from both calendar view and roster management
   * @param shiftId - The ID of the shift to delete
   * @param rosterId - Optional roster ID (will be auto-detected if not provided)
   */
  static async deleteShift(
    shiftId: number | string,
    rosterId?: string,
    actor: AuditActor | null = null,
  ) {
    const shiftIdNum = typeof shiftId === 'string' ? Number(shiftId) : shiftId;
    const before = await AuditService.shiftSnapshot(shiftIdNum);
    await deleteShift(shiftIdNum, { rosterId, cancelTrades: true });
    await AuditService.shiftDeleted(before, actor);
  }

  static async cancelPostShift(
    shiftId: string,
    userId: string,
    actor: AuditActor | null = null,
  ) {
    const data = await cancelShiftPost(shiftId, userId);
    await cancelRelatedTrades(shiftId);
    const snapshot = await AuditService.shiftSnapshot(shiftId);
    if (snapshot) {
      await AuditService.record({
        companyId: snapshot.companyId,
        type: 'trade.post_cancelled',
        actor,
        shiftId,
        subjectEmployeeId: userId,
      });
    }
    return data;
  }

  static async getPostedShiftsByEmployee(
    employeeId: string,
  ): Promise<MyPostedShift[]> {
    const data = await getPostedShiftsByEmployee(employeeId);
    if (!data?.length) return [];

    return Promise.all(
      data.map(async (shift) => {
        const [offers, currShift, acceptedTrades] = await Promise.all([
          this.getTradeOffersByShift(shift.id),
          getShiftById(shift.id),
          getAcceptedTradesByShift(shift.id),
        ]);

        const hasAcceptedOffer = acceptedTrades?.length > 0;
        const managerStatus = hasAcceptedOffer
          ? acceptedTrades[0].manager_review_status
          : null;

        return {
          shift_id: shift.id.toString(),
          shift: currShift,
          offers,
          posted_at: new Date(),
          accepted_offer: hasAcceptedOffer,
          manager_reviewed_offer: managerStatus,
        } as MyPostedShift;
      }),
    );
  }

  static async getAvailableShifts(
    employeeId: string,
    companyId: string,
  ): Promise<Shift[]> {
    const data = await getAvailableShiftsForEmployee(employeeId, companyId);
    if (!data?.length) return [];

    const shiftPromises = data.map((shift) => getShiftById(shift.id));
    return Promise.all(shiftPromises);
  }

  static async createTradeOffer(
    posted_shift_id: number,
    offered_shift_id: number,
    company_id: string,
    shift_owner_id: string,
    offering_employee_id: string,
    notes: string,
    shift_start_date: Date,
    actor: AuditActor | null = null,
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
      throw new Error('You already have a pending offer for these shifts');
    }

    const trade = await insertTradeOffer(
      posted_shift_id,
      offered_shift_id,
      company_id,
      shift_owner_id,
      offering_employee_id,
      notes,
      shift_start_date,
    );
    await AuditService.record({
      companyId: company_id,
      type: 'trade.offered',
      actor,
      shiftId: posted_shift_id,
      tradeId: trade?.id ?? null,
      subjectEmployeeId: shift_owner_id,
      detail: {
        postedShiftId: posted_shift_id,
        offeredShiftId: offered_shift_id,
        ownerId: shift_owner_id,
        offeringEmployeeId: offering_employee_id,
      },
    });
    return trade;
  }

  static async getTradeRequestsByCompany(
    companyId: string,
  ): Promise<TradeRequest[]> {
    const data = await getTradeRequestsByCompany(companyId);
    if (!data?.length) return [];

    return Promise.all(
      data.map(async (trade) => {
        const [postedShift, offeredShift, requesterData, targetData] =
          await Promise.all([
            getShiftById(trade.posted_shift_id),
            getShiftById(trade.offered_shift_id),
            getEmployeeProfile(trade.offering_employee_id),
            getEmployeeProfile(trade.shift_owner_id),
          ]);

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
  }

  static async getTradeOffersByShift(shiftId: string): Promise<TradeOffer[]> {
    const data = await getPendingTradeOffersByShift(shiftId);
    if (!data?.length) return [];

    const offers = await Promise.all(
      data.map(async (trade) => {
        try {
          const [offeredShift, employeeData] = await Promise.all([
            getShiftById(trade.offered_shift_id),
            getEmployeeProfile(trade.offering_employee_id),
          ]);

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
          console.error(`Skipping trade offer ${trade.id}:`, err);
          return null;
        }
      }),
    );

    return offers.filter((offer): offer is TradeOffer => offer !== null);
  }

  static async ownerRespondToOffer(
    tradeOfferId: string,
    userId: string,
    action: 'accepted' | 'rejected',
    actor: AuditActor | null = null,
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
      throw new Error('Not your shift');
    }

    if (trade.owner_review_status !== 'pending') {
      throw new Error('Already responded to this offer');
    }

    if (action === 'accepted') {
      await cancelPreviousAcceptedTrades(trade.posted_shift_id, tradeOfferId);
    }

    const updated = await updateTradeOwnerResponse(tradeOfferId, action);
    await AuditService.record({
      companyId: trade.company_id,
      type:
        action === 'accepted' ? 'trade.owner_accepted' : 'trade.owner_rejected',
      actor,
      shiftId: trade.posted_shift_id,
      tradeId: tradeOfferId,
      subjectEmployeeId: trade.offering_employee_id,
      detail: {
        postedShiftId: trade.posted_shift_id,
        offeredShiftId: trade.offered_shift_id,
        ownerId: trade.shift_owner_id,
        offeringEmployeeId: trade.offering_employee_id,
      },
    });
    return updated;
  }

  static async managerRespondToTrade(
    requestId: string,
    managerId: string,
    action: 'approve' | 'reject',
    reason?: string,
    actor: AuditActor | null = null,
  ) {
    const trade = await getTradeRequestById(requestId);

    if (trade.owner_review_status !== 'accepted') {
      throw new Error("Shift owner hasn't accepted this trade yet");
    }

    const alreadyReviewed = ['approved', 'rejected'].includes(
      trade.manager_review_status,
    );
    if (alreadyReviewed) {
      throw new Error('Trade already reviewed');
    }

    if (action === 'approve') {
      // Before anything is written: approving also closes the other offers
      // and takes the shift off the trading board, so a refusal after that
      // would leave the trade half-approved.
      await this.assertTradeCompliant(trade);
      await approveTradeRequest(requestId, managerId);
      await swapShiftEmployees(
        trade.posted_shift_id,
        trade.offered_shift_id,
        trade.offering_employee_id,
        trade.shift_owner_id,
      );
      await AuditService.record({
        companyId: trade.company_id,
        type: 'trade.approved',
        actor,
        shiftId: trade.posted_shift_id,
        tradeId: requestId,
        subjectEmployeeId: trade.shift_owner_id,
        detail: tradeDetail(trade),
      });

      return {
        trade_id: requestId,
        status: 'approved',
        shifts_swapped: true,
      };
    }

    if (!reason) {
      throw new Error('Need a reason for rejection');
    }

    const rejected = await rejectTradeRequest(requestId, managerId, reason);
    await AuditService.record({
      companyId: trade.company_id,
      type: 'trade.rejected',
      actor,
      shiftId: trade.posted_shift_id,
      tradeId: requestId,
      subjectEmployeeId: trade.shift_owner_id,
      detail: { ...tradeDetail(trade), reason: reason.slice(0, 500) },
    });
    return rejected;
  }

  /**
   * Re-run the offer-time check at approval. Rosters move between an offer
   * and its approval (shifts are assigned, edited and traded in between), so
   * an offer that was compliant then may not be now. Reads both shifts fresh
   * and checks the people the swap will give them to.
   */
  private static async assertTradeCompliant(trade: {
    company_id: string;
    posted_shift_id: number;
    offered_shift_id: number;
    shift_owner_id: string;
    offering_employee_id: string;
  }): Promise<void> {
    const [postedShift, offeredShift] = await Promise.all([
      getShiftById(trade.posted_shift_id),
      getShiftById(trade.offered_shift_id),
    ]);
    const settings = await getCompanySettings(trade.company_id);
    const { owner, offerer } = await AssignmentComplianceService.checkTrade(
      {
        postedShift,
        offeredShift,
        shiftOwnerId: trade.shift_owner_id,
        offeringEmployeeId: trade.offering_employee_id,
      },
      settings,
    );
    if (owner.compliant && offerer.compliant) return;

    const who =
      !owner.compliant && !offerer.compliant
        ? 'both employees'
        : !owner.compliant
          ? 'the shift owner'
          : 'the employee taking the shift';
    throw new NonCompliantChangeError(
      `Approving this trade would put ${who} out of compliance.`,
      [...owner.warnings, ...offerer.warnings],
    );
  }

  static async getMyOutgoingTrades(
    employeeId: string,
  ): Promise<TradeRequest[]> {
    const data = await getOutgoingTradesByEmployee(employeeId);
    if (!data?.length) return [];

    return data.map((trade) => ({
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
  }
  static async cancelTradeOffer(
    tradeRequestId: string,
    userId: string,
    actor: AuditActor | null = null,
  ) {
    const tradeRequest = await getTradeRequestById(tradeRequestId);

    if (!tradeRequest) {
      throw new Error('Trade request not found');
    }

    if (tradeRequest.offering_employee_id !== userId) {
      throw new Error('Not your trade to cancel');
    }

    const cancelled = await cancelTradeOffer(tradeRequestId, userId);
    await AuditService.record({
      companyId: tradeRequest.company_id,
      type: 'trade.offer_cancelled',
      actor,
      shiftId: tradeRequest.posted_shift_id,
      tradeId: tradeRequestId,
      subjectEmployeeId: userId,
      detail: tradeDetail(tradeRequest),
    });
    return cancelled;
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
    actor: AuditActor | null = null,
  ) {
    const before = await AuditService.shiftSnapshot(shiftId);
    const updated = await updateShift(shiftId, updates);
    await AuditService.shiftEdited(before, updated, actor);
    return updated;
  }
}
