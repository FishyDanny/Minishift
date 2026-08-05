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

export interface UnassignedShift {
  shift_id: number;
  start: string;
  end: string;
  role_tag: string;
}

export interface SchedulerStatistics {
  total_shifts_requested: number;
  total_shifts_scheduled: number;
  unassigned_shifts: number;
  /** Absent on the no_shifts short-circuit. */
  workers_used?: number;
  /** Whole hours assigned, keyed by employee id. Absent on no_shifts. */
  worker_hours?: Record<string, number>;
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
