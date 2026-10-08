import { pool } from '../utils/database';
import type {
  Timecard,
  TimecardFlag,
  TimecardStatus,
} from '../../../shared/types/timecard.types';
import type { RosterSlot, WorkedInterval } from '../utils/timecard-rules';
import { workedMinutes } from '../utils/timecard-rules';

/**
 * The SQL behind timecards (#9). Every query is scoped by company_id; the
 * service passes the session's company and never one from a request. The
 * recorded punches are written once here and never updated (the database
 * refuses it as well, migration 021).
 */

interface Row {
  id: string;
  employee_id: string | null;
  employee_name: string;
  shift_id: number | null;
  recorded_clock_in_at: Date;
  recorded_clock_out_at: Date | null;
  clock_in_at: Date;
  clock_out_at: Date | null;
  break_minutes: number;
  status: TimecardStatus;
  source: 'self' | 'manager';
  flags: TimecardFlag[];
  employee_note: string | null;
  decided_by_name: string | null;
  decided_at: Date | null;
  decision_reason: string | null;
  export_batch_id: string | null;
}

const iso = (d: Date | null): string | null =>
  d ? new Date(d).toISOString() : null;

export const toCard = (r: Row): Timecard => ({
  id: r.id,
  employeeId: r.employee_id,
  employeeName: r.employee_name,
  shiftId: r.shift_id === null ? null : Number(r.shift_id),
  clockInAt: new Date(r.clock_in_at).toISOString(),
  clockOutAt: iso(r.clock_out_at),
  recordedClockInAt: new Date(r.recorded_clock_in_at).toISOString(),
  recordedClockOutAt: iso(r.recorded_clock_out_at),
  breakMinutes: r.break_minutes,
  status: r.status,
  source: r.source,
  flags: r.flags,
  employeeNote: r.employee_note,
  decidedByName: r.decided_by_name,
  decidedAt: iso(r.decided_at),
  decisionReason: r.decision_reason,
  exported: r.export_batch_id !== null,
  workedMinutes: r.clock_out_at
    ? workedMinutes(
        new Date(r.clock_in_at),
        new Date(r.clock_out_at),
        r.break_minutes,
      )
    : null,
});

const COLUMNS = `id, employee_id, employee_name, shift_id, recorded_clock_in_at,
  recorded_clock_out_at, clock_in_at, clock_out_at, break_minutes, status, source,
  flags, employee_note, decided_by_name, decided_at, decision_reason, export_batch_id`;

const one = async (
  sql: string,
  params: unknown[],
): Promise<Timecard | null> => {
  const { rows } = await pool.query<Row>(sql, params);
  return rows[0] ? toCard(rows[0]) : null;
};

export const getCard = (companyId: string, id: string) =>
  one(`SELECT ${COLUMNS} FROM timecards WHERE company_id = $1 AND id = $2`, [
    companyId,
    id,
  ]);

export const getOpenCard = (companyId: string, employeeId: string) =>
  one(
    `SELECT ${COLUMNS} FROM timecards
      WHERE company_id = $1 AND employee_id = $2 AND status = 'open'`,
    [companyId, employeeId],
  );

/** Published, live shifts of the person overlapping [from, to]. */
export async function getRosteredSlots(
  companyId: string,
  employeeId: string,
  from: Date,
  to: Date,
): Promise<RosterSlot[]> {
  const { rows } = await pool.query<{
    id: number;
    time_start: Date;
    time_end: Date;
    role_tag: string;
  }>(
    `SELECT s.id, s.time_start, s.time_end, s.role_tag
       FROM shifts s JOIN rosters r ON r.id = s.roster_id AND r.company_id = s.company_id
      WHERE s.company_id = $1 AND s.employee_id = $2
        AND s.status IN ('scheduled', 'active') AND r.published_at IS NOT NULL
        AND s.time_end > $3 AND s.time_start < $4
      ORDER BY s.time_start`,
    [companyId, employeeId, from, to],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    start: r.time_start,
    end: r.time_end,
    roleTag: r.role_tag,
  }));
}

export interface NewCard {
  companyId: string;
  employeeId: string;
  employeeName: string;
  shiftId: number | null;
  shiftSnapshot: { start: string; end: string; roleTag: string } | null;
  clockInAt: Date;
  clockOutAt: Date | null;
  breakMinutes: number;
  status: TimecardStatus;
  source: 'self' | 'manager';
  flags: TimecardFlag[];
}

/** Inserts a card. A second open card for the person fails with code 23505. */
export const insertCard = (c: NewCard) =>
  one(
    `INSERT INTO timecards
       (company_id, employee_id, employee_name, shift_id, shift_snapshot,
        recorded_clock_in_at, recorded_clock_out_at, clock_in_at, clock_out_at,
        break_minutes, status, source, flags)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $6, $7, $8, $9, $10, $11)
     RETURNING ${COLUMNS}`,
    [
      c.companyId,
      c.employeeId,
      c.employeeName,
      c.shiftId,
      c.shiftSnapshot ? JSON.stringify(c.shiftSnapshot) : null,
      c.clockInAt,
      c.clockOutAt,
      c.breakMinutes,
      c.status,
      c.source,
      c.flags,
    ],
  );

/** Closes the open card with the server's clock, as the raw and working time. */
export const closeCard = (
  companyId: string,
  id: string,
  at: Date,
  note: string | null,
  flags: TimecardFlag[],
) =>
  one(
    `UPDATE timecards SET recorded_clock_out_at = $3, clock_out_at = $3, status = 'pending',
            employee_note = $4, flags = $5
      WHERE company_id = $1 AND id = $2 AND status = 'open' RETURNING ${COLUMNS}`,
    [companyId, id, at, note, flags],
  );

/** Corrects the working times, in a card that is pending or rejected. */
export const updateCard = (
  companyId: string,
  id: string,
  p: {
    clockInAt: Date;
    clockOutAt: Date;
    breakMinutes: number;
    flags: TimecardFlag[];
  },
) =>
  one(
    `UPDATE timecards SET clock_in_at = $3, clock_out_at = $4, break_minutes = $5, flags = $6,
            status = 'pending', decided_by = NULL, decided_by_name = NULL, decided_at = NULL, decision_reason = NULL
      WHERE company_id = $1 AND id = $2 AND status IN ('pending', 'rejected') AND export_batch_id IS NULL
      RETURNING ${COLUMNS}`,
    [companyId, id, p.clockInAt, p.clockOutAt, p.breakMinutes, p.flags],
  );

/** Moves a card from one status to another, only if it is still in the first. */
export const decideCard = (
  companyId: string,
  id: string,
  from: TimecardStatus,
  to: TimecardStatus,
  by: { id: string; name: string } | null,
  reason: string | null,
) =>
  one(
    `UPDATE timecards SET status = $4, decided_by = $5, decided_by_name = $6,
            decided_at = CASE WHEN $4 = 'pending' THEN NULL ELSE now() END, decision_reason = $7
      WHERE company_id = $1 AND id = $2 AND status = $3 AND export_batch_id IS NULL
      RETURNING ${COLUMNS}`,
    [companyId, id, from, to, by?.id ?? null, by?.name ?? null, reason],
  );

export async function insertEvent(e: {
  companyId: string;
  timecardId: string;
  type:
    | 'clocked_in'
    | 'clocked_out'
    | 'edited'
    | 'manual_created'
    | 'approved'
    | 'rejected'
    | 'reopened';
  actor: { id: string; name: string };
  reason: string | null;
  before: unknown;
  after: unknown;
}): Promise<void> {
  await pool.query(
    `INSERT INTO timecard_events (company_id, timecard_id, event_type, actor_id, actor_label, reason, before_state, after_state)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)`,
    [
      e.companyId,
      e.timecardId,
      e.type,
      e.actor.id,
      e.actor.name,
      e.reason,
      e.before === null ? null : JSON.stringify(e.before),
      e.after === null ? null : JSON.stringify(e.after),
    ],
  );
}

export async function listCards(
  companyId: string,
  f: { employeeId?: string; status?: TimecardStatus; from?: Date; to?: Date },
  limit: number,
): Promise<Timecard[]> {
  const { rows } = await pool.query<Row>(
    `SELECT ${COLUMNS} FROM timecards
      WHERE company_id = $1
        AND ($2::uuid IS NULL OR employee_id = $2) AND ($3::text IS NULL OR status = $3)
        AND ($4::timestamptz IS NULL OR clock_in_at >= $4) AND ($5::timestamptz IS NULL OR clock_in_at < $5)
      ORDER BY clock_in_at DESC LIMIT $6`,
    [
      companyId,
      f.employeeId ?? null,
      f.status ?? null,
      f.from ?? null,
      f.to ?? null,
      limit,
    ],
  );
  return rows.map(toCard);
}

/** The person's other worked intervals around a card, for the limit flags. */
export async function getWorkedIntervals(
  companyId: string,
  employeeId: string,
  from: Date,
  to: Date,
  excludeId: string | null,
): Promise<WorkedInterval[]> {
  const { rows } = await pool.query<{ clock_in_at: Date; clock_out_at: Date }>(
    `SELECT clock_in_at, clock_out_at FROM timecards
      WHERE company_id = $1 AND employee_id = $2 AND clock_out_at IS NOT NULL
        AND status IN ('pending', 'approved') AND ($5::uuid IS NULL OR id <> $5)
        AND clock_in_at >= $3 AND clock_in_at < $4`,
    [companyId, employeeId, from, to, excludeId],
  );
  return rows.map((r) => ({ start: r.clock_in_at, end: r.clock_out_at }));
}

export async function getRoundingMinutes(companyId: string): Promise<number> {
  const { rows } = await pool.query<{ r: number }>(
    'SELECT coalesce((SELECT timecard_rounding_minutes FROM company_settings WHERE company_id = $1), 0) AS r',
    [companyId],
  );
  return Number(rows[0].r);
}

/** Approved, not yet exported cards that started in [from, to). */
export const listExportable = (companyId: string, from: Date, to: Date) =>
  pool
    .query<Row>(
      `SELECT ${COLUMNS} FROM timecards
        WHERE company_id = $1 AND status = 'approved' AND export_batch_id IS NULL
          AND clock_in_at >= $2 AND clock_in_at < $3 ORDER BY clock_in_at LIMIT 5000`,
      [companyId, from, to],
    )
    .then((r) => r.rows.map(toCard));

/** Records an export and locks its cards, in one transaction. Returns the batch id. */
export async function createExportBatch(
  companyId: string,
  by: { id: string; name: string },
  fromDate: string,
  toDate: string,
  ids: ReadonlyArray<string>,
  totalMinutes: number,
  rounding: number,
): Promise<string> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO timecard_exports (company_id, created_by, created_by_name, from_date, to_date, row_count, total_minutes, rounding_minutes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        companyId,
        by.id,
        by.name,
        fromDate,
        toDate,
        ids.length,
        totalMinutes,
        rounding,
      ],
    );
    await client.query(
      `UPDATE timecards SET export_batch_id = $2
        WHERE company_id = $1 AND id = ANY($3::uuid[]) AND export_batch_id IS NULL AND status = 'approved'`,
      [companyId, rows[0].id, ids],
    );
    await client.query('COMMIT');
    return rows[0].id;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
