// Contract for the OR-Tools CP-SAT auto-scheduler. The Express layer at
// POST /scheduler/generate-schedule proxies to the Python service and applies
// the returned assignments before responding, so these shapes describe what
// the client can rely on after a successful run.

/** Solver outcome. `no_shifts` means there was nothing to assign. */
export type SchedulerStatus =
  | 'optimal'
  | 'feasible'
  | 'infeasible'
  | 'no_shifts';

export interface ScheduledShift {
  shift_id: number;
  employee_id: string;
  start: string;
  end: string;
  duration_mins: number;
}

/**
 * Why a person could not take an unfilled shift. Produced by the solver's
 * explain.py, which applies exactly the rules the solver does. Times are
 * venue-local ISO strings without an offset ("2026-10-05T06:00:00"); hours
 * are rounded to two decimal places.
 *
 * `source` is "roster" when the conflict involves a shift this solve gave the
 * person, and "existing" when it comes from fixed facts: their availability,
 * their role, or shifts they already held. A "roster" reason is true of this
 * roster, not proof nobody could ever take the shift: moving the other shift
 * could free them up.
 */
export type BlockSource = 'existing' | 'roster';

export type BlockReason =
  | { code: 'no_availability'; source: BlockSource }
  | {
      code: 'unavailable';
      source: BlockSource;
      /** Their windows that touch the shift's local date, possibly none. */
      windows: { start: string; end: string }[];
    }
  | {
      code: 'role';
      source: BlockSource;
      employee_role: string;
      shift_role: string;
    }
  | {
      code: 'overlap';
      source: BlockSource;
      other_start: string;
      other_end: string;
    }
  | {
      code: 'daily';
      source: BlockSource;
      date: string;
      hours_already: number;
      shift_hours: number;
      limit_hours: number;
    }
  | {
      code: 'monthly';
      source: BlockSource;
      month: string;
      hours_already: number;
      shift_hours: number;
      limit_hours: number;
    }
  | {
      code: 'rest';
      source: BlockSource;
      other_start: string;
      other_end: string;
      rest_hours: number;
      limit_hours: number;
    };

export type BlockReasonCode = BlockReason['code'];

export interface ShiftBlocker {
  employee_id: string;
  /** Filled in by the Node layer where it knows the name. */
  employee_name?: string;
  reasons: BlockReason[];
}

export interface UnassignedShift {
  shift_id: number;
  /** Venue-local, "2026-10-05T06:00:00". */
  start: string;
  end: string;
  role_tag: string;
  /** Every non-admin staff member and what ruled them out. */
  blockers?: ShiftBlocker[];
  /**
   * People with no rule against them: they could have taken it, which only
   * happens when the solver stopped at its time limit.
   */
  unexplained?: string[];
}

/** GET /roster-week/why-unfilled — open shifts in a range, explained. */
export interface WhyUnfilledResult {
  timezone: string;
  shifts: UnassignedShift[];
  /** Staff names by id, for people listed in `unexplained`. */
  names: Record<string, string>;
}

/** A staff member's name, for labelling blockers on the client. */
export interface StaffName {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface SchedulerStatistics {
  total_shifts_requested: number;
  total_shifts_scheduled: number;
  unassigned_shifts: number;
  /** Absent on the no_shifts short-circuit. */
  workers_used?: number;
  /** Whole hours assigned, keyed by employee id. Absent on no_shifts. */
  worker_hours?: Record<string, number>;
  /** Exact minutes assigned, keyed by employee id. */
  worker_minutes?: Record<string, number>;
}

export interface SchedulerResult {
  status: SchedulerStatus;
  company_id?: string;
  month?: number;
  year?: number;
  scheduled_shifts: ScheduledShift[];
  unassigned_shifts: UnassignedShift[];
  statistics: SchedulerStatistics;
}

export interface GenerateScheduleRequest {
  company_id: string;
  /** 1-12. */
  month: number;
  year: number;
}

export interface GenerateScheduleResponse {
  success: boolean;
  message?: string;
  data: SchedulerResult;
}
