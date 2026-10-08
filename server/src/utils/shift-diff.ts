import type { AuditDetail } from '../../../shared/types/audit.types';

/** The parts of a shift an audit event cares about, with times as ISO text. */
export interface ShiftSnapshot {
  id: number | string;
  companyId: string;
  employeeId: string | null;
  start: string;
  end: string;
  roleTag: string;
  location: string | null;
  status: string;
}

/** A shift row as the repository returns it, or the Shift type's shape. */
export interface ShiftRowLike {
  id: number | string;
  company_id: string;
  employee_id?: string | null;
  time_start: Date | string;
  time_end: Date | string;
  role_tag: string;
  location?: string | null;
  status: string;
}

const iso = (value: Date | string): string => new Date(value).toISOString();

export function snapshotOf(row: ShiftRowLike): ShiftSnapshot {
  return {
    id: row.id,
    companyId: row.company_id,
    employeeId: row.employee_id ?? null,
    start: iso(row.time_start),
    end: iso(row.time_end),
    roleTag: row.role_tag,
    location: row.location ? row.location : null,
    status: row.status,
  };
}

export interface ShiftChange {
  field: 'start' | 'end' | 'roleTag' | 'location' | 'status';
  from: string | null;
  to: string | null;
}

export interface ShiftDiff {
  /** Changes to when, what or where, and to the status. Not the assignee. */
  changes: ShiftChange[];
  assigneeChanged: boolean;
  from: string | null;
  to: string | null;
  cancelled: boolean;
}

const FIELDS: ReadonlyArray<ShiftChange['field']> = [
  'start',
  'end',
  'roleTag',
  'location',
  'status',
];

/** What an edit changed, field by field. Pure. */
export function diffShift(
  before: ShiftSnapshot,
  after: ShiftSnapshot,
): ShiftDiff {
  const changes: ShiftChange[] = [];
  for (const field of FIELDS) {
    if (before[field] !== after[field]) {
      changes.push({ field, from: before[field], to: after[field] });
    }
  }
  return {
    changes,
    assigneeChanged: before.employeeId !== after.employeeId,
    from: before.employeeId,
    to: after.employeeId,
    cancelled: before.status !== 'cancelled' && after.status === 'cancelled',
  };
}

/** The facts of a shift worth keeping when it is created or deleted. */
export function shiftDetail(s: ShiftSnapshot): AuditDetail {
  return {
    start: s.start,
    end: s.end,
    roleTag: s.roleTag,
    location: s.location,
    status: s.status,
    employeeId: s.employeeId,
  };
}
