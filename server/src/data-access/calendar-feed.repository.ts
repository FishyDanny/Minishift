import { pool } from '../utils/database';
import type { FeedShift } from '../utils/ics';

/** Who a feed token belongs to. */
export interface FeedOwner {
  tokenId: string;
  companyId: string;
  profileId: string;
}

export interface LiveFeedRow {
  createdAt: Date;
  lastUsedAt: Date | null;
}

interface OwnerRow {
  id: string;
  company_id: string;
  profile_id: string;
}

interface LiveRow {
  created_at: Date;
  last_used_at: Date | null;
}

interface ShiftRow {
  id: string | number;
  time_start: Date;
  time_end: Date;
  role_tag: string;
  location: string | null;
  created_at: Date;
}

/**
 * The live token with this hash, if its person still belongs to the company
 * the token was made for. This is the one query that has to find a company
 * from a secret instead of being given one, so it is cross-tenant by nature:
 * when row-level security is switched on it must keep running as the owner
 * role (docs/HARDENING.md, step 4). Everything after it is scoped to the
 * company it returns.
 */
export async function findLiveTokenByHash(
  tokenHash: string,
): Promise<FeedOwner | null> {
  const { rows } = await pool.query<OwnerRow>(
    `SELECT t.id, t.company_id, t.profile_id
       FROM calendar_feed_tokens t
       JOIN profiles p ON p.id = t.profile_id AND p.company_id = t.company_id
      WHERE t.token_hash = $1 AND t.revoked_at IS NULL`,
    [tokenHash],
  );
  if (rows.length === 0) return null;
  return {
    tokenId: rows[0].id,
    companyId: rows[0].company_id,
    profileId: rows[0].profile_id,
  };
}

/** The person's live feed, if they have one. */
export async function getLiveFeed(
  companyId: string,
  profileId: string,
): Promise<LiveFeedRow | null> {
  const { rows } = await pool.query<LiveRow>(
    `SELECT created_at, last_used_at FROM calendar_feed_tokens
      WHERE company_id = $1 AND profile_id = $2 AND revoked_at IS NULL`,
    [companyId, profileId],
  );
  if (rows.length === 0) return null;
  return { createdAt: rows[0].created_at, lastUsedAt: rows[0].last_used_at };
}

/**
 * Ends the person's live feed, if any, and starts a new one with this hash,
 * in one transaction, so there is never a moment with two live feeds or with
 * none after a successful call. Returns when the new one was made.
 */
export async function replaceFeed(
  companyId: string,
  profileId: string,
  tokenHash: string,
): Promise<Date> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE calendar_feed_tokens SET revoked_at = now()
        WHERE company_id = $1 AND profile_id = $2 AND revoked_at IS NULL`,
      [companyId, profileId],
    );
    const { rows } = await client.query<{ created_at: Date }>(
      `INSERT INTO calendar_feed_tokens (company_id, profile_id, token_hash)
       VALUES ($1, $2, $3) RETURNING created_at`,
      [companyId, profileId, tokenHash],
    );
    await client.query('COMMIT');
    return rows[0].created_at;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

/** Ends the person's live feed. Returns whether there was one. */
export async function revokeFeed(
  companyId: string,
  profileId: string,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE calendar_feed_tokens SET revoked_at = now()
      WHERE company_id = $1 AND profile_id = $2 AND revoked_at IS NULL`,
    [companyId, profileId],
  );
  return (rowCount ?? 0) > 0;
}

/**
 * Notes that a calendar app read the feed, at most once every ten minutes per
 * feed, so an hourly poll from several devices does not write on every read.
 */
export async function touchFeed(tokenId: string): Promise<void> {
  await pool.query(
    `UPDATE calendar_feed_tokens SET last_used_at = now()
      WHERE id = $1
        AND (last_used_at IS NULL OR last_used_at < now() - interval '10 minutes')`,
    [tokenId],
  );
}

/**
 * The person's own shifts that overlap [from, to], for the feed.
 *
 * Only shifts on a published roster: a week the manager has not published
 * is still a draft and is not for staff to see, in their calendar or
 * anywhere else they cannot be changed back. Cancelled and completed shifts
 * are left out, so a calendar app that replaces the whole feed on each read
 * drops them. Capped, so one person cannot make an enormous file.
 */
export async function listFeedShifts(
  companyId: string,
  profileId: string,
  from: Date,
  to: Date,
): Promise<FeedShift[]> {
  const { rows } = await pool.query<ShiftRow>(
    `SELECT s.id, s.time_start, s.time_end, s.role_tag, s.location, s.created_at
       FROM shifts s
       JOIN rosters r ON r.id = s.roster_id AND r.company_id = s.company_id
      WHERE s.company_id = $1
        AND s.employee_id = $2
        AND s.status IN ('scheduled', 'active')
        AND r.published_at IS NOT NULL
        AND s.time_end > $3
        AND s.time_start < $4
      ORDER BY s.time_start ASC, s.id ASC
      LIMIT 1000`,
    [companyId, profileId, from, to],
  );
  return rows.map((r) => ({
    id: r.id,
    start: r.time_start,
    end: r.time_end,
    roleTag: r.role_tag,
    location: r.location,
    createdAt: r.created_at,
  }));
}
