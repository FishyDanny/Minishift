import { ShiftStatus } from './shift.types';

export interface BidCountRow {
  shift_id: number;
  bid_count: number;
}

export interface ShiftBidRow {
  shift_id: number;
}

export interface BulkBidResult {
  shiftId: number;
  success: boolean;
  error?: string;
  details?: string[];
}

// Database table interfaces
export interface ShiftBid {
  id: string;
  shift_id: number;
  bidder_id: string;
  company_id: string;
  created_at: string;
}

export interface ShiftBidCount {
  shift_id: number;
  bid_count: number;
}

/**
 * A shift open for bidding, as returned by GET /bids/available.
 *
 * This is the bid-board projection rather than the canonical Shift: ids are
 * numeric here, employee_id is null while the shift is unassigned, and the
 * row carries the denormalised bid_count plus the caller's own hasBid flag.
 */
export interface AvailableShift {
  id: number;
  company_id: string;
  employee_id: string | null;
  role_tag: string;
  location: string | null;
  status: ShiftStatus;
  date: string;
  time_start: string;
  time_end: string;
  bid_count: number;
  hasBid: boolean;
}

/** Outcome of the authed employee's bid on a shift. */
export type BidDerivedStatus = 'pending' | 'accepted' | 'lost';

/**
 * A shift the authed employee has bid on, as returned by GET /bids/mine.
 * derivedStatus is computed server-side from the shift assignment.
 */
export interface MyBidShift extends AvailableShift {
  derivedStatus: BidDerivedStatus;
}
