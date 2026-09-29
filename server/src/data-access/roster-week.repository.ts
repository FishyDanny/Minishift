import type { PoolClient } from 'pg';
import { pool } from '../utils/database';

/**
 * Reads and writes for the roster page that are scoped by company from the
 * session, in their own module so they do not collide with the tenant-scoping
 * work on roster.repository.ts and shift.repository.ts.
 *
 * Every query here filters on company_id. Ids that arrive from a client are
 * sequential integers and are never trusted on their own.
 */

export interface CompanyShiftRow {
  id: number;
  time_start: Date;
  time_end: Date;
  role_tag: string;
  employee_id: string | null;
  first_name: string | null;
  last_name: string | null;
  roster_id: number | null;
  is_overnight: boolean;
  location: string | null;
  created_by: string | null;
}

export interface RosterRow {
  id: number;
  date: string;
  published_at: Date | null;
}

/** Every shift a company has starting in [from, to), with assignee names. */
export async function getCompanyShiftsBetween(
  companyId: string,
  fromIso: string,
  toIso: string,
): Promise<CompanyShiftRow[]> {
  const { rows } = await pool.query<CompanyShiftRow>(
    `SELECT s.id, s.time_start, s.time_end, s.role_tag, s.employee_id,
            p.first_name, p.last_name, s.roster_id, s.is_overnight,
            s.location, s.created_by
     FROM shifts s
     LEFT JOIN profiles p
       ON p.id = s.employee_id AND p.company_id = s.company_id
     WHERE s.company_id = $1
       AND s.time_start >= $2
       AND s.time_start < $3
       AND s.status <> 'cancelled'
     ORDER BY s.time_start ASC, s.id ASC`,
    [companyId, fromIso, toIso],
  );
  return rows;
}

/** Roster rows for a company between two local dates, inclusive. */
export async function getCompanyRostersBetween(
  companyId: string,
  fromDate: string,
  toDate: string,
): Promise<RosterRow[]> {
  const { rows } = await pool.query<RosterRow>(
    `SELECT id, to_char(date, 'YYYY-MM-DD') AS date, published_at
     FROM rosters
     WHERE company_id = $1 AND date >= $2::date AND date <= $3::date
     ORDER BY date ASC, id ASC`,
    [companyId, fromDate, toDate],
  );
  return rows;
}

/**
 * The company's roster row for a local date, created if there is none. The
 * first row wins when a date has several (older data can), matching how the
 * roster page has always grouped them.
 */
async function rosterIdForDate(
  client: PoolClient,
  companyId: string,
  date: string,
  createdBy: string,
): Promise<number> {
  const existing = await client.query<{ id: number }>(
    `SELECT id FROM rosters
     WHERE company_id = $1 AND date = $2::date
     ORDER BY created_at ASC, id ASC
     LIMIT 1`,
    [companyId, date],
  );
  if (existing.rows.length > 0) return existing.rows[0].id;

  const created = await client.query<{ id: number }>(
    `INSERT INTO rosters (date, roster_name, shifts, company_id, created_by)
     VALUES ($1::date, $2, '[]'::jsonb, $3, $4)
     RETURNING id`,
    [date, `Roster ${date}`, companyId, createdBy],
  );
  return created.rows[0].id;
}

export interface NewRosterShift {
  companyId: string;
  createdBy: string;
  date: string;
  start: Date;
  end: Date;
  roleTag: string;
  isOvernight: boolean;
}

/**
 * Create an open shift inside the roster for its local date, in one
 * transaction. This replaces the client sending rosterId -1, which violated
 * the roster foreign key and made "New shift" fail on every fresh company.
 */
export async function insertShiftInRoster(
  input: NewRosterShift,
): Promise<{ id: number; rosterId: number }> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const rosterId = await rosterIdForDate(
      client,
      input.companyId,
      input.date,
      input.createdBy,
    );
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO shifts
         (employee_id, company_id, roster_id, time_start, time_end,
          role_tag, date, is_overnight, created_by)
       VALUES (NULL, $1, $2, $3, $4, $5, $6::date, $7, $8)
       RETURNING id`,
      [
        input.companyId,
        rosterId,
        input.start.toISOString(),
        input.end.toISOString(),
        input.roleTag,
        input.date,
        input.isOvernight,
        input.createdBy,
      ],
    );
    const shiftId = rows[0].id;
    await client.query(
      `UPDATE rosters SET shifts = shifts || $2::jsonb
       WHERE id = $1 AND company_id = $3`,
      [rosterId, JSON.stringify([shiftId]), input.companyId],
    );
    await client.query('COMMIT');
    return { id: shiftId, rosterId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Give every shift in [from, to) that has no roster a roster for its local
 * date, so publishing a week covers every shift in it and not just the ones
 * that happened to be created through the roster page.
 *
 * `localDateOf` turns an instant into the venue-local date; it is passed in so
 * this module stays free of timezone logic.
 */
export async function attachLooseShifts(
  companyId: string,
  fromIso: string,
  toIso: string,
  createdBy: string,
  localDateOf: (instant: Date) => string,
): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<{ id: number; time_start: Date }>(
      `SELECT id, time_start FROM shifts
       WHERE company_id = $1 AND roster_id IS NULL
         AND time_start >= $2 AND time_start < $3
       ORDER BY time_start ASC`,
      [companyId, fromIso, toIso],
    );
    for (const shift of rows) {
      const date = localDateOf(new Date(shift.time_start));
      const rosterId = await rosterIdForDate(
        client,
        companyId,
        date,
        createdBy,
      );
      await client.query(
        `UPDATE shifts SET roster_id = $2 WHERE id = $1 AND company_id = $3`,
        [shift.id, rosterId, companyId],
      );
      await client.query(
        `UPDATE rosters SET shifts = shifts || $2::jsonb
         WHERE id = $1 AND company_id = $3`,
        [rosterId, JSON.stringify([shift.id]), companyId],
      );
    }
    await client.query('COMMIT');
    return rows.length;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export interface SolverShiftRow {
  id: number;
  time_start: Date;
  time_end: Date;
  role_tag: string;
}

export interface SolverAssignedRow {
  id: number;
  employee_id: string;
  time_start: Date;
  time_end: Date;
}

/** Open (unassigned) shifts starting in [from, to), for the solver. */
export async function getOpenShiftsBetween(
  companyId: string,
  fromIso: string,
  toIso: string,
): Promise<SolverShiftRow[]> {
  const { rows } = await pool.query<SolverShiftRow>(
    `SELECT id, time_start, time_end, role_tag
     FROM shifts
     WHERE company_id = $1 AND employee_id IS NULL
       AND time_start >= $2 AND time_start < $3
       AND status <> 'cancelled'
     ORDER BY time_start ASC, id ASC`,
    [companyId, fromIso, toIso],
  );
  return rows;
}

/** Assigned shifts starting in [from, to), for rest and hour checks. */
export async function getAssignedShiftsBetween(
  companyId: string,
  fromIso: string,
  toIso: string,
): Promise<SolverAssignedRow[]> {
  const { rows } = await pool.query<SolverAssignedRow>(
    `SELECT id, employee_id, time_start, time_end
     FROM shifts
     WHERE company_id = $1 AND employee_id IS NOT NULL
       AND time_start >= $2 AND time_start < $3
       AND status <> 'cancelled'
     ORDER BY time_start ASC, id ASC`,
    [companyId, fromIso, toIso],
  );
  return rows;
}

export interface SolverAvailabilityRow {
  employee_id: string;
  start: Date;
  end: Date;
  /** Start of the window this one repeats, if it is a repeat. */
  parent_start: Date | null;
}

/**
 * Availability windows of a company's staff that overlap [from, to). Joined
 * through profiles so only this company's people are returned.
 */
export async function getAvailabilityOverlapping(
  companyId: string,
  fromIso: string,
  toIso: string,
): Promise<SolverAvailabilityRow[]> {
  const { rows } = await pool.query<SolverAvailabilityRow>(
    `SELECT a.employee_id, a.start, a."end", par.start AS parent_start
     FROM availabilities a
     JOIN profiles p ON p.id = a.employee_id AND p.company_id = $1
     LEFT JOIN availabilities par ON par.id = a.parent_id
     WHERE a.start < $3 AND a."end" > $2
     ORDER BY a.employee_id, a.start ASC`,
    [companyId, fromIso, toIso],
  );
  return rows;
}

export interface StaffRow {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
}

/** Everyone in the company, for names and the solver's role map. */
export async function getCompanyStaff(companyId: string): Promise<StaffRow[]> {
  const { rows } = await pool.query<StaffRow>(
    `SELECT id, first_name, last_name, role
     FROM profiles
     WHERE company_id = $1
     ORDER BY first_name ASC, last_name ASC`,
    [companyId],
  );
  return rows;
}
