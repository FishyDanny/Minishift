import type { PoolClient } from 'pg';
import { pool } from '../utils/database';
import type {
  EmployeePolicyAck,
  Policy,
  PolicyAcknowledgement,
  PolicyAckStatusRow,
  PolicyBodyFormat,
  PolicyState,
  PolicyVersionSummary,
} from '../../../shared/types/hr.types';

/**
 * Policies keyed on their lineage (policy_group_id, migration 012), not on
 * their title (#115). Every read that decides what a person must acknowledge
 * uses IN_FORCE_SQL, so the library, pending lists, counts and the tracking
 * report cannot disagree (#114, #116).
 */

/** A version in force: published, not replaced, not withdrawn. */
export const IN_FORCE_SQL = (alias = 'p'): string =>
  `${alias}.published_at IS NOT NULL
   AND ${alias}.superseded_by IS NULL
   AND ${alias}.archived_at IS NULL`;

/** SQL for the state of a version, matching PolicyState. */
const STATE_SQL = (alias = 'p'): string => `CASE
    WHEN ${alias}.published_at IS NULL THEN 'draft'
    WHEN ${alias}.archived_at IS NOT NULL THEN 'withdrawn'
    WHEN ${alias}.superseded_by IS NOT NULL THEN 'superseded'
    ELSE 'current' END`;

/**
 * The people who are expected to acknowledge policies: everyone in the
 * company except the owner (who writes them), sample-week staff (who can
 * never sign in), people whose end date has passed, and people whose
 * offboarding checklist is finished. Without those exclusions a completion
 * figure never reaches 100% and gets ignored (#116). $1 is the company.
 */
const ACTIVE_STAFF_SQL = `
  SELECT pr.id, pr.first_name, pr.last_name, pr.email, pr.role
  FROM profiles pr
  LEFT JOIN profile_extensions x ON x.profile_id = pr.id
  WHERE pr.company_id = $1
    AND pr.role <> 'admin'
    AND NOT COALESCE(pr.is_sample, false)
    AND (x.end_date IS NULL OR x.end_date > CURRENT_DATE)
    AND NOT (
      EXISTS (SELECT 1 FROM offboarding_tasks o WHERE o.profile_id = pr.id)
      AND NOT EXISTS (
        SELECT 1 FROM offboarding_tasks o
        WHERE o.profile_id = pr.id AND o.status IN ('pending', 'in_progress')
      )
    )`;

export interface PolicyWithState extends Policy {
  state: PolicyState;
}

export const getPolicy = async (
  companyId: string,
  id: string,
): Promise<PolicyWithState | null> => {
  const { rows } = await pool.query<PolicyWithState>(
    `SELECT p.*, ${STATE_SQL()} AS state
     FROM policies p
     WHERE p.id = $1::uuid AND p.company_id = $2`,
    [id, companyId],
  );
  return rows[0] ?? null;
};

/** The version in force and any unpublished draft of a lineage. */
export const getLineageHeads = async (
  companyId: string,
  groupId: string,
): Promise<{
  current: Policy | null;
  draft: Policy | null;
  latest: Policy | null;
}> => {
  const { rows } = await pool.query<Policy>(
    `SELECT p.* FROM policies p
     WHERE p.company_id = $1 AND p.policy_group_id = $2::uuid
     ORDER BY p.version DESC`,
    [companyId, groupId],
  );
  const current =
    rows.find((r) => r.published_at && !r.superseded_by && !r.archived_at) ??
    null;
  const draft = rows.find((r) => !r.published_at) ?? null;
  return { current, draft, latest: rows[0] ?? null };
};

/** The lineage whose newest version carries exactly this title, if any. */
export const findLineageByTitle = async (
  companyId: string,
  title: string,
): Promise<string | null> => {
  const { rows } = await pool.query<{ policy_group_id: string }>(
    `SELECT policy_group_id FROM (
       SELECT DISTINCT ON (policy_group_id) policy_group_id, title
       FROM policies WHERE company_id = $1
       ORDER BY policy_group_id, version DESC
     ) latest
     WHERE title = $2
     LIMIT 1`,
    [companyId, title],
  );
  return rows[0]?.policy_group_id ?? null;
};

/** Insert a draft as the next version of a lineage (or a new lineage). */
export const insertDraft = async (input: {
  companyId: string;
  groupId: string | null;
  title: string;
  body: string;
  bodyFormat: PolicyBodyFormat;
}): Promise<Policy> => {
  const { rows } = await pool.query<Policy>(
    `INSERT INTO policies
       (company_id, policy_group_id, title, body, body_format, version)
     VALUES (
       $1,
       COALESCE($2::uuid, gen_random_uuid()),
       $3, $4, $5,
       COALESCE(
         (SELECT MAX(version) FROM policies
          WHERE company_id = $1 AND policy_group_id = $2::uuid),
         0
       ) + 1
     )
     RETURNING *`,
    [input.companyId, input.groupId, input.title, input.body, input.bodyFormat],
  );
  return rows[0];
};

/** Edit an unpublished draft. Returns null if it is not an editable draft. */
export const updateDraft = async (
  companyId: string,
  id: string,
  patch: { title?: string; body?: string; bodyFormat?: PolicyBodyFormat },
): Promise<Policy | null> => {
  const { rows } = await pool.query<Policy>(
    `UPDATE policies
     SET title = COALESCE($3, title),
         body = COALESCE($4, body),
         body_format = COALESCE($5, body_format)
     WHERE id = $1::uuid AND company_id = $2 AND published_at IS NULL
     RETURNING *`,
    [
      id,
      companyId,
      patch.title ?? null,
      patch.body ?? null,
      patch.bodyFormat ?? null,
    ],
  );
  return rows[0] ?? null;
};

/** Delete an unpublished draft. Nothing can have acknowledged a draft. */
export const deleteDraft = async (
  companyId: string,
  id: string,
): Promise<boolean> => {
  const { rowCount } = await pool.query(
    `DELETE FROM policies
     WHERE id = $1::uuid AND company_id = $2 AND published_at IS NULL`,
    [id, companyId],
  );
  return (rowCount ?? 0) > 0;
};

/**
 * Publish a draft and supersede whatever was in force in the same lineage,
 * in one transaction.
 */
export const publishDraft = async (
  companyId: string,
  id: string,
): Promise<Policy | null> => {
  const client: PoolClient = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<Policy>(
      `UPDATE policies SET published_at = now()
       WHERE id = $1::uuid AND company_id = $2 AND published_at IS NULL
       RETURNING *`,
      [id, companyId],
    );
    const published = rows[0];
    if (!published) {
      await client.query('ROLLBACK');
      return null;
    }
    await client.query(
      `UPDATE policies SET superseded_by = $1
       WHERE company_id = $2 AND policy_group_id = $3 AND id <> $1
         AND published_at IS NOT NULL AND superseded_by IS NULL`,
      [published.id, companyId, published.policy_group_id],
    );
    await client.query('COMMIT');
    return published;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
};

/** Take the version in force out of force, keeping its history. */
export const withdrawVersion = async (
  companyId: string,
  id: string,
): Promise<Policy | null> => {
  const { rows } = await pool.query<Policy>(
    `UPDATE policies p SET archived_at = now()
     WHERE p.id = $1::uuid AND p.company_id = $2 AND ${IN_FORCE_SQL()}
     RETURNING *`,
    [id, companyId],
  );
  return rows[0] ?? null;
};

/** One row per lineage for the library, with the viewer's and staff counts. */
export interface LibraryRow {
  policy_group_id: string;
  latest_id: string;
  latest_version: number;
  latest_title: string;
  latest_state: PolicyState;
  latest_published_at: string | null;
  current_id: string | null;
  current_version: number | null;
  current_title: string | null;
  current_published_at: string | null;
  draft_id: string | null;
  draft_version: number | null;
  viewer_acknowledged: boolean;
  acknowledged_count: number;
  staff_count: number;
}

export const listLibrary = async (
  companyId: string,
  viewerId: string,
): Promise<LibraryRow[]> => {
  const { rows } = await pool.query<LibraryRow>(
    `WITH staff AS (${ACTIVE_STAFF_SQL}),
     latest AS (
       SELECT DISTINCT ON (policy_group_id) p.*, ${STATE_SQL()} AS state
       FROM policies p WHERE p.company_id = $1
       ORDER BY policy_group_id, version DESC
     ),
     cur AS (
       SELECT DISTINCT ON (policy_group_id) p.*
       FROM policies p WHERE p.company_id = $1 AND ${IN_FORCE_SQL()}
       ORDER BY policy_group_id, version DESC
     ),
     drafts AS (
       SELECT DISTINCT ON (policy_group_id) p.id, p.version, p.policy_group_id
       FROM policies p WHERE p.company_id = $1 AND p.published_at IS NULL
       ORDER BY policy_group_id, version DESC
     )
     SELECT l.policy_group_id,
            l.id AS latest_id, l.version AS latest_version,
            l.title AS latest_title, l.state AS latest_state,
            l.published_at AS latest_published_at,
            c.id AS current_id, c.version AS current_version,
            c.title AS current_title, c.published_at AS current_published_at,
            d.id AS draft_id, d.version AS draft_version,
            EXISTS (
              SELECT 1 FROM policy_acknowledgements a
              WHERE a.policy_id = c.id AND a.policy_version = c.version
                AND a.profile_id = $2::uuid
            ) AS viewer_acknowledged,
            (SELECT COUNT(*)::int FROM policy_acknowledgements a
             JOIN staff s ON s.id = a.profile_id
             WHERE a.policy_id = c.id AND a.policy_version = c.version
            ) AS acknowledged_count,
            (SELECT COUNT(*)::int FROM staff) AS staff_count
     FROM latest l
     LEFT JOIN cur c ON c.policy_group_id = l.policy_group_id
     LEFT JOIN drafts d ON d.policy_group_id = l.policy_group_id
     ORDER BY lower(COALESCE(c.title, l.title))`,
    [companyId, viewerId],
  );
  return rows;
};

/** When the viewer acknowledged this exact version, if they did. */
export const viewerAcknowledgedAt = async (
  policyId: string,
  version: number,
  profileId: string,
): Promise<string | null> => {
  const { rows } = await pool.query<{ acknowledged_at: string }>(
    `SELECT acknowledged_at FROM policy_acknowledgements
     WHERE policy_id = $1::uuid AND policy_version = $2 AND profile_id = $3::uuid`,
    [policyId, version, profileId],
  );
  return rows[0]?.acknowledged_at ?? null;
};

export const listVersions = async (
  companyId: string,
  groupId: string,
): Promise<PolicyVersionSummary[]> => {
  const { rows } = await pool.query<PolicyVersionSummary>(
    `SELECT p.id, p.version, p.title, ${STATE_SQL()} AS state,
            p.published_at, p.archived_at, p.created_at,
            (SELECT COUNT(*)::int FROM policy_acknowledgements a
             WHERE a.policy_id = p.id AND a.policy_version = p.version
            ) AS acknowledged_count
     FROM policies p
     WHERE p.company_id = $1 AND p.policy_group_id = $2::uuid
     ORDER BY p.version DESC`,
    [companyId, groupId],
  );
  return rows;
};

/** Every active person against one version in force (#116). */
export const ackStatusFor = async (
  companyId: string,
  policy: Policy,
): Promise<PolicyAckStatusRow[]> => {
  const { rows } = await pool.query<PolicyAckStatusRow>(
    `WITH staff AS (${ACTIVE_STAFF_SQL})
     SELECT s.id AS profile_id, s.first_name, s.last_name, s.email, s.role,
            cur.acknowledged_at,
            (SELECT MAX(a.policy_version) FROM policy_acknowledgements a
             JOIN policies v ON v.id = a.policy_id
             WHERE a.profile_id = s.id AND v.policy_group_id = $3::uuid
            ) AS last_acknowledged_version,
            CASE WHEN cur.acknowledged_at IS NULL
                 THEN FLOOR(EXTRACT(EPOCH FROM (now() - $4::timestamptz)) / 86400)::int
            END AS days_outstanding
     FROM staff s
     LEFT JOIN policy_acknowledgements cur
       ON cur.profile_id = s.id AND cur.policy_id = $2::uuid
      AND cur.policy_version = $5
     ORDER BY (cur.acknowledged_at IS NOT NULL), lower(s.last_name), lower(s.first_name)`,
    [
      companyId,
      policy.id,
      policy.policy_group_id,
      policy.published_at,
      policy.version,
    ],
  );
  return rows;
};

/** An employee's acknowledgements, newest first, with what is in force now. */
export const acknowledgementsOf = async (
  companyId: string,
  profileId: string,
): Promise<EmployeePolicyAck[]> => {
  const { rows } = await pool.query<EmployeePolicyAck>(
    `SELECT a.policy_id, p.policy_group_id, p.title, a.policy_version AS version,
            a.acknowledged_at,
            (SELECT c.version FROM policies c
             WHERE c.policy_group_id = p.policy_group_id AND ${IN_FORCE_SQL('c')}
             ORDER BY c.version DESC LIMIT 1) AS current_version
     FROM policy_acknowledgements a
     JOIN policies p ON p.id = a.policy_id
     WHERE a.company_id = $1 AND a.profile_id = $2::uuid
     ORDER BY a.acknowledged_at DESC`,
    [companyId, profileId],
  );
  return rows;
};

/** Is this profile in this company? Guards per-employee reads. */
export const profileInCompany = async (
  companyId: string,
  profileId: string,
): Promise<boolean> => {
  const { rows } = await pool.query(
    'SELECT 1 FROM profiles WHERE id = $1::uuid AND company_id = $2',
    [profileId, companyId],
  );
  return rows.length > 0;
};

/** Record an acknowledgement (idempotent on policy + person + version). */
export const insertAcknowledgement = async (
  policyId: string,
  profileId: string,
  companyId: string,
  version: number,
): Promise<PolicyAcknowledgement | null> => {
  const { rows } = await pool.query<PolicyAcknowledgement>(
    `INSERT INTO policy_acknowledgements
       (policy_id, profile_id, company_id, policy_version)
     VALUES ($1::uuid, $2::uuid, $3, $4)
     ON CONFLICT (policy_id, profile_id, policy_version) DO NOTHING
     RETURNING *`,
    [policyId, profileId, companyId, version],
  );
  return rows[0] ?? null;
};
