import { pool } from '../utils/database';
import type {
  AppNotification,
  NotificationType,
} from '../../../shared/types/notification.types';

export interface NewNotification {
  companyId: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  sourceEventId: number;
}

interface Row {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  created_at: Date;
  read_at: Date | null;
}

const toNotification = (r: Row): AppNotification => ({
  id: r.id,
  type: r.type,
  title: r.title,
  body: r.body,
  link: r.link,
  createdAt: new Date(r.created_at).toISOString(),
  readAt: r.read_at ? new Date(r.read_at).toISOString() : null,
});

/**
 * Adds notifications, skipping any the person already has for the same event
 * and kind (the unique index), and returns the ones actually added.
 */
export async function insertNotifications(
  rows: ReadonlyArray<NewNotification>,
): Promise<Array<NewNotification & { id: string }>> {
  const added: Array<NewNotification & { id: string }> = [];
  for (const n of rows) {
    const res = await pool.query<{ id: string }>(
      `INSERT INTO notifications
         (company_id, recipient_id, type, title, body, link, source_event_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [
        n.companyId,
        n.recipientId,
        n.type,
        n.title,
        n.body,
        n.link,
        n.sourceEventId,
      ],
    );
    if (res.rows[0]) added.push({ ...n, id: res.rows[0].id });
  }
  return added;
}

/** A person's notifications, newest first, older than `before` when given. */
export async function listForRecipient(
  companyId: string,
  recipientId: string,
  before: string | null,
  limit: number,
): Promise<AppNotification[]> {
  const { rows } = await pool.query<Row>(
    `SELECT id, type, title, body, link, created_at, read_at
       FROM notifications
      WHERE company_id = $1 AND recipient_id = $2
        AND ($3::timestamptz IS NULL OR created_at < $3::timestamptz)
      ORDER BY created_at DESC, id DESC
      LIMIT $4`,
    [companyId, recipientId, before, limit],
  );
  return rows.map(toNotification);
}

export async function countUnread(
  companyId: string,
  recipientId: string,
): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM notifications
      WHERE company_id = $1 AND recipient_id = $2 AND read_at IS NULL`,
    [companyId, recipientId],
  );
  return rows[0].n;
}

/** Marks one of the person's own notifications read. False if it is not theirs. */
export async function markRead(
  companyId: string,
  recipientId: string,
  id: string,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE notifications SET read_at = COALESCE(read_at, now())
      WHERE id = $3::uuid AND company_id = $1 AND recipient_id = $2`,
    [companyId, recipientId, id],
  );
  return (rowCount ?? 0) > 0;
}

export async function markAllRead(
  companyId: string,
  recipientId: string,
): Promise<number> {
  const { rowCount } = await pool.query(
    `UPDATE notifications SET read_at = now()
      WHERE company_id = $1 AND recipient_id = $2 AND read_at IS NULL`,
    [companyId, recipientId],
  );
  return rowCount ?? 0;
}

export async function markEmailed(ids: ReadonlyArray<string>): Promise<void> {
  if (ids.length === 0) return;
  await pool.query(
    'UPDATE notifications SET emailed_at = now() WHERE id = ANY($1::uuid[])',
    [ids],
  );
}

export interface Recipient {
  id: string;
  email: string;
  first_name: string;
  is_sample: boolean;
}

/** The people behind these ids, limited to this company. */
export async function getRecipients(
  companyId: string,
  ids: ReadonlyArray<string>,
): Promise<Recipient[]> {
  if (ids.length === 0) return [];
  const { rows } = await pool.query<Recipient>(
    `SELECT id, email, coalesce(first_name, '') AS first_name,
            COALESCE(is_sample, false) AS is_sample
       FROM profiles WHERE company_id = $1 AND id = ANY($2::uuid[])`,
    [companyId, ids],
  );
  return rows;
}

/** Managers and the owner, who decide trades. */
export async function getManagerIds(companyId: string): Promise<string[]> {
  const { rows } = await pool.query<{ id: string }>(
    `SELECT id FROM profiles
      WHERE company_id = $1 AND role IN ('manager', 'admin')`,
    [companyId],
  );
  return rows.map((r) => r.id);
}

/** Whether the shift is on a roster whose week has been published. */
export async function isShiftPublished(
  companyId: string,
  shiftId: number,
): Promise<boolean> {
  const { rows } = await pool.query<{ published: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM shifts s JOIN rosters r ON r.id = s.roster_id
        WHERE s.id = $2 AND s.company_id = $1 AND r.published_at IS NOT NULL
     ) AS published`,
    [companyId, shiftId],
  );
  return rows[0].published;
}

/** Deletes notifications older than `cutoff`. Cross-company maintenance. */
export async function purgeNotificationsBefore(cutoff: Date): Promise<number> {
  const { rowCount } = await pool.query(
    'DELETE FROM notifications WHERE created_at < $1',
    [cutoff],
  );
  return rowCount ?? 0;
}
