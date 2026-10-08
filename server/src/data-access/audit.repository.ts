import { pool } from '../utils/database';
import type {
  AuditActorKind,
  AuditDetail,
  AuditEvent,
  AuditEventFilter,
  AuditEventType,
} from '../../../shared/types/audit.types';

export interface NewAuditRow {
  companyId: string;
  eventType: AuditEventType;
  actorKind: AuditActorKind;
  actorId: string | null;
  actorLabel: string;
  subjectEmployeeId: string | null;
  subjectLabel: string | null;
  shiftId: number | null;
  rosterId: number | null;
  tradeId: string | null;
  detail: AuditDetail;
}

interface EventRow {
  id: number;
  occurred_at: Date;
  event_type: AuditEventType;
  actor_kind: AuditActorKind;
  actor_id: string | null;
  actor_label: string;
  subject_employee_id: string | null;
  subject_label: string | null;
  shift_id: number | null;
  roster_id: number | null;
  trade_id: string | null;
  detail: AuditDetail;
}

const toEvent = (r: EventRow): AuditEvent => ({
  id: Number(r.id),
  occurredAt: new Date(r.occurred_at).toISOString(),
  type: r.event_type,
  actorKind: r.actor_kind,
  actorId: r.actor_id,
  actorLabel: r.actor_label,
  subjectEmployeeId: r.subject_employee_id,
  subjectLabel: r.subject_label,
  shiftId: r.shift_id === null ? null : Number(r.shift_id),
  rosterId: r.roster_id === null ? null : Number(r.roster_id),
  tradeId: r.trade_id,
  detail: r.detail,
});

/** Adds one event. Returns its id. */
export async function insertAuditEvent(row: NewAuditRow): Promise<number> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO shift_audit_events
       (company_id, event_type, actor_kind, actor_id, actor_label,
        subject_employee_id, subject_label, shift_id, roster_id, trade_id, detail)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
     RETURNING id`,
    [
      row.companyId,
      row.eventType,
      row.actorKind,
      row.actorId,
      row.actorLabel,
      row.subjectEmployeeId,
      row.subjectLabel,
      row.shiftId,
      row.rosterId,
      row.tradeId,
      JSON.stringify(row.detail),
    ],
  );
  return Number(rows[0].id);
}

/** "First Last" for each profile in the company, to copy onto a row. */
export async function getProfileLabels(
  companyId: string,
  ids: ReadonlyArray<string>,
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { rows } = await pool.query<{ id: string; label: string }>(
    `SELECT id, trim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')) AS label
       FROM profiles WHERE company_id = $1 AND id = ANY($2::uuid[])`,
    [companyId, ids],
  );
  return new Map(rows.map((r) => [r.id, r.label || 'Unknown']));
}

export interface AuditCursor {
  occurredAt: string;
  id: number;
}

/**
 * Newest first, one page. Keyset paging on (occurred_at, id) so a page never
 * skips or repeats a row while new events arrive. Asks for `limit` rows; the
 * service passes one more than it shows to learn whether there is a next page.
 */
export async function listAuditEvents(
  companyId: string,
  filter: AuditEventFilter,
  cursor: AuditCursor | null,
  limit: number,
): Promise<AuditEvent[]> {
  const where: string[] = ['company_id = $1'];
  const params: unknown[] = [companyId];
  const add = (sql: string, value: unknown): void => {
    params.push(value);
    where.push(sql.replace('?', `$${params.length}`));
  };
  if (filter.from) add('occurred_at >= ?::timestamptz', filter.from);
  if (filter.to) add('occurred_at < ?::timestamptz', filter.to);
  if (filter.types && filter.types.length > 0) {
    add('event_type = ANY(?::text[])', filter.types);
  }
  if (filter.employeeId) {
    params.push(filter.employeeId);
    where.push(
      `(subject_employee_id = $${params.length}::uuid OR actor_id = $${params.length}::uuid)`,
    );
  }
  if (filter.shiftId !== undefined) add('shift_id = ?', filter.shiftId);
  if (cursor) {
    params.push(cursor.occurredAt, cursor.id);
    where.push(
      `(occurred_at, id) < ($${params.length - 1}::timestamptz, $${params.length}::bigint)`,
    );
  }
  params.push(limit);
  const { rows } = await pool.query<EventRow>(
    `SELECT id, occurred_at, event_type, actor_kind, actor_id, actor_label,
            subject_employee_id, subject_label, shift_id, roster_id, trade_id, detail
       FROM shift_audit_events
      WHERE ${where.join(' AND ')}
      ORDER BY occurred_at DESC, id DESC
      LIMIT $${params.length}`,
    params,
  );
  return rows.map(toEvent);
}

/**
 * Deletes events older than `cutoff`, at most `batchSize` of them, and returns
 * how many went. The table refuses deletes (migration 018) unless the
 * transaction sets minishift.audit_purge, which only this function does.
 * Cross-company by design: it is maintenance, run as the owner role.
 */
export async function purgeAuditEventsBefore(
  cutoff: Date,
  batchSize: number,
): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL minishift.audit_purge = 'on'");
    const res = await client.query(
      `DELETE FROM shift_audit_events WHERE id IN (
         SELECT id FROM shift_audit_events
          WHERE occurred_at < $1 ORDER BY id LIMIT $2)`,
      [cutoff, batchSize],
    );
    await client.query('COMMIT');
    return res.rowCount ?? 0;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
