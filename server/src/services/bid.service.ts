import {
  deleteBid as repoDeleteBid,
  fetchAvailableShifts,
  fetchBidCountsForShiftIds,
  fetchMyBidShiftIds,
  fetchShiftsByIds,
  insertBidIfNotExists,
  ShiftWithCount,
} from '../data-access/bid.repository';
import {
  getShiftById,
  getShiftsByEmployee,
} from '../data-access/shift.repository';
import { ComplianceService } from './compliance.service';
import { canBidOnShift } from '../utils/roles';

export interface BulkBidResult {
  shiftId: number;
  success: boolean;
  error?: string;
  details?: string[];
}

export class BidService {
  /**
   * Get all available shifts for bidding
   * @param companyId - The company ID
   * @param role - The employee's role (for role hierarchy checking)
   * @param bidderId - The employee ID to check if they've already bid
   * @returns Array of available shifts with bid counts and hasBid flag
   */
  static async getAvailableBids(
    companyId: string,
    role: string,
    bidderId: string,
  ) {
    const shifts = await fetchAvailableShifts(companyId, role, true);
    const ids = shifts.map((s) => s.id);
    const counts = await fetchBidCountsForShiftIds(ids);
    const myBidIds = await fetchMyBidShiftIds(companyId, bidderId);
    const myBidsSet = new Set(myBidIds);

	
    const withCounts: (ShiftWithCount & { hasBid: boolean })[] = shifts.map(
      (s) => ({
        ...(s as any),
        bid_count: counts[s.id] ?? 0,
        hasBid: myBidsSet.has(s.id),
      }),
    );

    return withCounts;
  }

  /**
   * Get all bids placed by the current employee
   * @param companyId - The company ID
   * @param bidderId - The employee ID
   * @returns Array of shifts the employee has bid on with their status
   */
  static async getMyBids(companyId: string, bidderId: string) {
    const myIds = await fetchMyBidShiftIds(companyId, bidderId);
    const shifts = await fetchShiftsByIds(companyId, myIds);
    const counts = await fetchBidCountsForShiftIds(shifts.map((s) => s.id));

    const items = shifts.map((s) => {
      const derivedStatus = !s.employee_id
        ? 'pending'
        : s.employee_id === bidderId
          ? 'accepted'
          : 'lost';

      return {
        ...(s as any),
        bid_count: counts[s.id] ?? 0,
        derivedStatus,
      };
    });

    return items;
  }

  /**
   * Place a single bid on a shift
   * @param companyId - The company ID
   * @param shiftId - The shift ID to bid on
   * @param bidderId - The employee ID placing the bid
   * @param role - The employee's role
   * @returns 'created' if new bid, 'exists' if already bid
   * @throws Error if validation fails
   */
  static async placeBid(
    companyId: string,
    shiftId: number,
    bidderId: string,
    role: string,
  ) {
    // validate shift exists and same company
    const shift = await getShiftById(shiftId);
    if (!shift || shift.company_id !== companyId) {
      const err: any = new Error('Shift not found');
      err.status = 404;
      throw err;
    }

    // check if shift open
    if (shift.employee_id) {
      const err: any = new Error('Shift is no longer open');
      err.status = 409;
      throw err;
    }

    // role compatibility - check hierarchy
    if (!canBidOnShift(role, String(shift.role_tag))) {
      const err: any = new Error(
        'Role hierarchy mismatch - cannot bid on this shift',
      );
      err.status = 400;
      throw err;
    }

    // compliance check
    const existing = await getShiftsByEmployee(bidderId);
    const compliance = ComplianceService.checkShiftCompliance(
      existing as any,
      shift as any,
    );
    if (!compliance.compliant) {
      const err: any = new Error(
        compliance.warnings.join(' | ') || 'Compliance check failed',
      );
      err.status = 400;
      err.details = compliance.warnings;
      throw err;
    }

    const { created } = await insertBidIfNotExists(
      companyId,
      shiftId,
      bidderId,
    );
    return created ? 'created' : 'exists';
  }

  /**
   * Place multiple bids at once (bulk bidding)
   * @param companyId - The company ID
   * @param shiftIds - Array of shift IDs to bid on
   * @param bidderId - The employee ID placing the bids
   * @param role - The employee's role
   * @returns Array of results for each bid (success/failure with details)
   */
  static async placeBulkBids(
    companyId: string,
    shiftIds: number[],
    bidderId: string,
    role: string,
  ): Promise<BulkBidResult[]> {
    const results: BulkBidResult[] = [];

    // Process each bid independently
    // This ensures one failure doesn't prevent other bids from being placed
    for (const shiftId of shiftIds) {
      try {
        await BidService.placeBid(companyId, shiftId, bidderId, role);
        results.push({
          shiftId,
          success: true,
        });
      } catch (err: any) {
        // Individual bid failed - capture the error but continue processing
        results.push({
          shiftId,
          success: false,
          error: err.message || 'Unknown error',
          details: err.details || [],
        });
      }
    }

    return results;
  }

  /**
   * Withdraw a bid from a shift
   * @param shiftId - The shift ID to withdraw bid from
   * @param bidderId - The employee ID withdrawing the bid
   */
  static async withdrawBid(shiftId: number, bidderId: string) {
    await repoDeleteBid(shiftId, bidderId);
  }
}
