import { Role } from './user.types';

/**
 * Defines the current status of a shift
 */
export type ShiftStatus = 'scheduled' | 'active' | 'completed' | 'cancelled';

export type ManagerReviewStatus =
  'pending' | 'approved' | 'rejected' | 'cancelled' | 'withdrawn' | null;

export type OwnerReviewStatus = 'pending' | 'accepted' | 'rejected';

/**
 * Interface representing a work shift.
 * Includes details such as employee ID, start and end times, location, department, and role.
 * @param {string} id - Unique identifier for the shift.
 * @param {string} employee_id - Identifier for the employee assigned to the shift.
 * @param {string} company_id - Identifier for the company.
 * @param {string} created_by - Identifier for the user who created the shift.
 * @param {Date | string} time_start - Start time of the shift.
 * @param {Date | string} time_end - End time of the shift.
 * @param {string} location - Location where the shift takes place.
 * @param {string} role_tag - Role of the employee during the shift.
 * @param {ShiftStatus} status - Current status of the shift.
 * @param {Date | string} created_at - Timestamp when the shift was created.
 */
export interface Shift {
  id: string;
  employee_id: string;
  company_id: string;
  time_start: Date | string;
  time_end: Date | string;
  location: string;
  role_tag: string;
  status: ShiftStatus;
  created_at: Date | string;
  employee?: {
    first_name: string;
    last_name: string;
  };
  is_trading: boolean;
}

export interface TradeOffer {
  offer_id: string;
  offering_employee_id: string;
  offering_employee: {
    first_name: string;
    last_name: string;
  };
  offered_shift: Shift;
  notes?: string;
  owner_review_status: OwnerReviewStatus;
  manager_review_status: ManagerReviewStatus;
  rejection_reason: string;
}

export interface MyPostedShift {
  shift_id: string;
  shift: Shift;
  offers: TradeOffer[];
  posted_at: Date;
  accepted_offer: boolean;
  manager_reviewed_offer: ManagerReviewStatus;
}

export interface TradeRequest {
  id: string;
  posted_shift_id: string;
  offered_shift_id: string;
  requester_id: string;
  requester: {
    first_name: string;
    last_name: string;
  };
  owner_id: string;
  owner: {
    first_name: string;
    last_name: string;
  };
  posted_shift: Shift;
  offered_shift: Shift;
  owner_review_status: OwnerReviewStatus;
  manager_review_status: ManagerReviewStatus;
  notes?: string;
  created_at: string;
  rejection_reason: string;
}

export interface ShiftSubset {
  id: string;
  start: string;
  end: string;
}

export interface ShiftAssignment {
  id: number;
  employee_id: string;
  start: Date;
  end: Date;
}

/**
 * The 400 a compliance-gated write answers with when the change would breach
 * the venue's daily cap, monthly cap or minimum rest. `error` repeats the
 * message with the reasons, because it is the field the web client and the
 * agent SDK show.
 */
export interface NonCompliantResponse {
  success: false;
  error: string;
  message: string;
  warnings: string[];
}

/** One item of `PATCH /shifts/bulk-assign`, as checked. */
export interface BulkAssignmentResult {
  shift_id: number;
  employee_id: string;
  compliant: boolean;
  warnings: string[];
}

/**
 * `PATCH /shifts/bulk-assign`. All or nothing: when any item would breach a
 * limit the answer is 400, nothing is written, and `results` says which items
 * failed and why. The passing items can be sent again on their own.
 */
export interface BulkAssignResponse {
  success: boolean;
  message: string;
  /** Present on a refusal: which assignments failed and why, in one line. */
  error?: string;
  results: BulkAssignmentResult[];
}

export const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export enum ViewMode {
  Day = '1d',
  ThreeDay = '3d',
  Week = '7d',
  Month = '1m',
}

/**
 * Interface for shift update data
 * Used when editing shift details
 */
export interface ShiftUpdateData {
  time_start: string;
  time_end: string;
  location: string;
  role_tag: string;
  status: string;
  employee_id: string | null;
}

/**
 * Interface for AssignShift shift object
 * Used in roster scheduling and shift assignment
 */
export interface RosterShift {
  shiftId: number;
  start_time: string;
  end_time: string;
  location?: string;
  role: string;
  assigned: string;
  rosterId: number;
  creatorId: string;
  companyId: string;
  isOvernight: boolean;
  status?: ShiftStatus;
}
