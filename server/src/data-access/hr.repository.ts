import { pool } from '../utils/database';
import { getCompanySettings } from './settings.repository';
import type { ComplianceLimits } from '../../../shared/types/settings.types';
import type {
  Policy,
  PolicyAcknowledgement,
  OnboardingTask,
  OffboardingTask,
  Screening,
  ProfileExtension,
  EmployeeDocument,
  EnrichedProfile,
  OnboardingProgress,
  Violation,
  ViolationFilter,
  DocumentType,
  HrTaskStatus,
  OnboardingTaskKind,
  OffboardingTaskKind,
  ScreeningKind,
  ScreeningStatus,
} from '../../../shared/types/hr.types';

// ---------------------------------------------------------------------------
// Policies
// ---------------------------------------------------------------------------

/** Create a draft policy version (version = next available for this title). */
export const createPolicyDraft = async (
  companyId: string,
  title: string,
  body: string,
): Promise<Policy> => {
  const { rows } = await pool.query(
    `INSERT INTO policies (company_id, title, body, version)
     VALUES ($1, $2, $3,
       COALESCE((SELECT MAX(version) FROM policies WHERE company_id = $1 AND title = $2), 0) + 1
     )
     RETURNING *`,
    [companyId, title, body],
  );
  return rows[0] as Policy;
};

/**
 * Publish a policy version: stamp published_at and supersede any previously
 * published version of the same title. Idempotent re-publish just re-stamps.
 */
export const publishPolicyVersion = async (
  policyId: string,
  companyId: string,
): Promise<Policy> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE policies
       SET published_at = now()
       WHERE id = $1::uuid AND company_id = $2
       RETURNING *`,
      [policyId, companyId],
    );
    if (rows.length === 0) {
      await client.query('ROLLBACK');
      throw new Error('Policy not found');
    }
    const published = rows[0] as Policy;
    // Supersede prior published versions of the same title.
    await client.query(
      `UPDATE policies
       SET superseded_by = $1
       WHERE company_id = $2 AND title = $3 AND id <> $1
         AND published_at IS NOT NULL AND superseded_by IS NULL`,
      [published.id, companyId, published.title],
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

/** Latest version per policy title for a company. */
export const listPolicies = async (companyId: string): Promise<Policy[]> => {
  const { rows } = await pool.query(
    `SELECT DISTINCT ON (title) *
     FROM policies
     WHERE company_id = $1
     ORDER BY title, version DESC`,
    [companyId],
  );
  return rows as Policy[];
};

/**
 * The versions of a policy that are in force: published and not replaced by a
 * later version. Every "what does this person still need to acknowledge"
 * query uses this one predicate, so the pending list, the profile count and
 * any tracking view cannot disagree (#114). A superseded version stays in the
 * table, and its acknowledgements stay true, but nobody is asked to agree to
 * it any more.
 */
export const CURRENT_POLICY_SQL = `p.published_at IS NOT NULL
       AND p.superseded_by IS NULL`;

/** Published policies this profile has not yet acknowledged. */
export const pendingPolicyAcks = async (
  companyId: string,
  profileId: string,
): Promise<Policy[]> => {
  const { rows } = await pool.query(
    `SELECT p.*
     FROM policies p
     WHERE p.company_id = $1
       AND ${CURRENT_POLICY_SQL}
       AND NOT EXISTS (
         SELECT 1 FROM policy_acknowledgements a
         WHERE a.policy_id = p.id
           AND a.profile_id = $2::uuid
           AND a.policy_version = p.version
       )
     ORDER BY p.title, p.version DESC`,
    [companyId, profileId],
  );
  return rows as Policy[];
};

/** Idempotent acknowledgement (UNIQUE policy+profile+version). */
export const acknowledgePolicy = async (
  policyId: string,
  profileId: string,
  companyId: string,
  version: number,
): Promise<PolicyAcknowledgement | null> => {
  const { rows } = await pool.query(
    `INSERT INTO policy_acknowledgements (policy_id, profile_id, company_id, policy_version)
     VALUES ($1::uuid, $2::uuid, $3, $4)
     ON CONFLICT (policy_id, profile_id, policy_version) DO NOTHING
     RETURNING *`,
    [policyId, profileId, companyId, version],
  );
  return rows.length > 0 ? (rows[0] as PolicyAcknowledgement) : null;
};

/** Count of published policies a profile still needs to acknowledge. */
export const pendingAckCount = async (
  companyId: string,
  profileId: string,
): Promise<number> => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM policies p
     WHERE p.company_id = $1
       AND ${CURRENT_POLICY_SQL}
       AND NOT EXISTS (
         SELECT 1 FROM policy_acknowledgements a
         WHERE a.policy_id = p.id AND a.profile_id = $2::uuid
           AND a.policy_version = p.version
       )`,
    [companyId, profileId],
  );
  return rows[0]?.count ?? 0;
};

// ---------------------------------------------------------------------------
// Onboarding
// ---------------------------------------------------------------------------

const DEFAULT_ONBOARDING: Array<{ title: string; kind: OnboardingTaskKind }> = [
  { title: 'Acknowledge required policies', kind: 'policy_ack' },
  { title: 'Complete your profile', kind: 'profile_complete' },
  { title: 'Upload ID / right-to-work documents', kind: 'doc_upload' },
  { title: 'Manager welcome & induction', kind: 'task' },
];

/** Generate the default onboarding checklist for a new join (idempotent). */
export const generateOnboardingTasks = async (
  profileId: string,
  companyId: string,
): Promise<OnboardingTask[]> => {
  const existing = await pool.query(
    `SELECT id FROM onboarding_tasks WHERE profile_id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
  if (existing.rowCount && existing.rowCount > 0) {
    const r = await pool.query(
      `SELECT * FROM onboarding_tasks WHERE profile_id = $1::uuid AND company_id = $2 ORDER BY created_at`,
      [profileId, companyId],
    );
    return r.rows as OnboardingTask[];
  }
  const values = DEFAULT_ONBOARDING.map(
    (_, i) => `($1::uuid, $2, $${3 + i * 2}, $${4 + i * 2})`,
  ).join(', ');
  const params: unknown[] = [profileId, companyId];
  DEFAULT_ONBOARDING.forEach((t) => {
    params.push(t.title, t.kind);
  });
  const { rows } = await pool.query(
    `INSERT INTO onboarding_tasks (profile_id, company_id, title, kind)
     VALUES ${values}
     RETURNING *`,
    params,
  );
  return rows as OnboardingTask[];
};

export const getOnboardingTasks = async (
  profileId: string,
  companyId: string,
): Promise<OnboardingTask[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM onboarding_tasks
     WHERE profile_id = $1::uuid AND company_id = $2
     ORDER BY created_at`,
    [profileId, companyId],
  );
  return rows as OnboardingTask[];
};

export const updateOnboardingTask = async (
  taskId: string,
  companyId: string,
  status: HrTaskStatus,
): Promise<OnboardingTask> => {
  const { rows } = await pool.query(
    `UPDATE onboarding_tasks
     SET status = $3,
         completed_at = CASE WHEN $3 IN ('done','skipped') THEN now() ELSE completed_at END
     WHERE id = $1::uuid AND company_id = $2
     RETURNING *`,
    [taskId, companyId, status],
  );
  if (rows.length === 0) throw new Error('Onboarding task not found');
  return rows[0] as OnboardingTask;
};

// ---------------------------------------------------------------------------
// Offboarding
// ---------------------------------------------------------------------------

const DEFAULT_OFFBOARDING: Array<{ title: string; kind: OffboardingTaskKind }> =
  [
    { title: 'Exit interview', kind: 'exit_interview' },
    { title: 'Revoke system access', kind: 'revoke_access' },
    { title: 'Final pay processed', kind: 'final_pay' },
    { title: 'Return equipment', kind: 'return_equipment' },
  ];

/** Generate the exit checklist (idempotent — re-run returns existing). */
export const generateOffboardingTasks = async (
  profileId: string,
  companyId: string,
): Promise<OffboardingTask[]> => {
  const existing = await pool.query(
    `SELECT id FROM offboarding_tasks WHERE profile_id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
  if (existing.rowCount && existing.rowCount > 0) {
    const r = await pool.query(
      `SELECT * FROM offboarding_tasks WHERE profile_id = $1::uuid AND company_id = $2 ORDER BY created_at`,
      [profileId, companyId],
    );
    return r.rows as OffboardingTask[];
  }
  const values = DEFAULT_OFFBOARDING.map(
    (_, i) => `($1::uuid, $2, $${3 + i * 2}, $${4 + i * 2})`,
  ).join(', ');
  const params: unknown[] = [profileId, companyId];
  DEFAULT_OFFBOARDING.forEach((t) => {
    params.push(t.title, t.kind);
  });
  const { rows } = await pool.query(
    `INSERT INTO offboarding_tasks (profile_id, company_id, title, kind)
     VALUES ${values}
     RETURNING *`,
    params,
  );
  return rows as OffboardingTask[];
};

export const getOffboardingTasks = async (
  profileId: string,
  companyId: string,
): Promise<OffboardingTask[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM offboarding_tasks
     WHERE profile_id = $1::uuid AND company_id = $2
     ORDER BY created_at`,
    [profileId, companyId],
  );
  return rows as OffboardingTask[];
};

export const updateOffboardingTask = async (
  taskId: string,
  companyId: string,
  status: HrTaskStatus,
): Promise<OffboardingTask> => {
  const { rows } = await pool.query(
    `UPDATE offboarding_tasks
     SET status = $3,
         completed_at = CASE WHEN $3 IN ('done','skipped') THEN now() ELSE completed_at END
     WHERE id = $1::uuid AND company_id = $2
     RETURNING *`,
    [taskId, companyId, status],
  );
  if (rows.length === 0) throw new Error('Offboarding task not found');
  return rows[0] as OffboardingTask;
};

// ---------------------------------------------------------------------------
// Screenings
// ---------------------------------------------------------------------------

export const createScreening = async (
  profileId: string,
  companyId: string,
  kind: ScreeningKind,
  providerRef: string | null,
  result: string | null,
  status: ScreeningStatus,
): Promise<Screening> => {
  const { rows } = await pool.query(
    `INSERT INTO screenings (profile_id, company_id, kind, status, provider_ref, result)
     VALUES ($1::uuid, $2, $3, $4, $5, $6)
     RETURNING *`,
    [profileId, companyId, kind, status, providerRef, result],
  );
  return rows[0] as Screening;
};

export const getScreenings = async (
  profileId: string,
  companyId: string,
): Promise<Screening[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM screenings
     WHERE profile_id = $1::uuid AND company_id = $2
     ORDER BY completed_at DESC NULLS LAST, id DESC`,
    [profileId, companyId],
  );
  return rows as Screening[];
};

// ---------------------------------------------------------------------------
// Profile extension + documents
// ---------------------------------------------------------------------------

export const getProfileExtension = async (
  profileId: string,
  companyId: string,
): Promise<ProfileExtension | null> => {
  const { rows } = await pool.query(
    `SELECT * FROM profile_extensions WHERE profile_id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
  return rows.length > 0 ? (rows[0] as ProfileExtension) : null;
};

export const upsertProfileExtension = async (
  profileId: string,
  companyId: string,
  patch: Partial<
    Pick<
      ProfileExtension,
      | 'emergency_contact'
      | 'certifications'
      | 'employment_history'
      | 'start_date'
      | 'end_date'
    >
  >,
): Promise<ProfileExtension> => {
  const { rows } = await pool.query(
    `INSERT INTO profile_extensions (profile_id, company_id, emergency_contact, certifications, employment_history, start_date, end_date)
     VALUES ($1::uuid, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6, $7)
     ON CONFLICT (profile_id) DO UPDATE SET
       emergency_contact = COALESCE($3::jsonb, profile_extensions.emergency_contact),
       certifications    = COALESCE($4::jsonb, profile_extensions.certifications),
       employment_history = COALESCE($5::jsonb, profile_extensions.employment_history),
       start_date        = COALESCE($6, profile_extensions.start_date),
       end_date          = COALESCE($7, profile_extensions.end_date),
       updated_at        = now()
     RETURNING *`,
    [
      profileId,
      companyId,
      patch.emergency_contact ? JSON.stringify(patch.emergency_contact) : null,
      patch.certifications ? JSON.stringify(patch.certifications) : null,
      patch.employment_history
        ? JSON.stringify(patch.employment_history)
        : null,
      patch.start_date ?? null,
      patch.end_date ?? null,
    ],
  );
  return rows[0] as ProfileExtension;
};

export const uploadDocument = async (
  profileId: string,
  companyId: string,
  type: DocumentType,
  storagePath: string,
): Promise<EmployeeDocument> => {
  const { rows } = await pool.query(
    `INSERT INTO employee_documents (profile_id, company_id, type, storage_path)
     VALUES ($1::uuid, $2, $3, $4)
     RETURNING *`,
    [profileId, companyId, type, storagePath],
  );
  return rows[0] as EmployeeDocument;
};

export const getDocuments = async (
  profileId: string,
  companyId: string,
): Promise<EmployeeDocument[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM employee_documents
     WHERE profile_id = $1::uuid AND company_id = $2
     ORDER BY uploaded_at DESC`,
    [profileId, companyId],
  );
  return rows as EmployeeDocument[];
};

// ---------------------------------------------------------------------------
// Enriched profile (aggregated read)
// ---------------------------------------------------------------------------

export const getEnrichedProfile = async (
  profileId: string,
  companyId: string,
): Promise<EnrichedProfile | null> => {
  const { rows } = await pool.query(
    `SELECT id, company_id, first_name, last_name, email, role, employment_type
     FROM profiles
     WHERE id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
  if (rows.length === 0) return null;
  const p = rows[0];

  const [extension, documents, screenings, onboarding, offboarding, pending] =
    await Promise.all([
      getProfileExtension(profileId, companyId),
      getDocuments(profileId, companyId),
      getScreenings(profileId, companyId),
      getOnboardingTasks(profileId, companyId),
      getOffboardingTasks(profileId, companyId),
      pendingAckCount(companyId, profileId),
    ]);

  return {
    profile_id: p.id,
    company_id: p.company_id,
    first_name: p.first_name,
    last_name: p.last_name,
    email: p.email ?? null,
    role: p.role,
    employment_type: p.employment_type,
    extension,
    documents,
    screenings,
    onboarding,
    offboarding,
    pending_policy_count: pending,
  } as EnrichedProfile;
};

export const getOnboardingProgress = async (
  profileId: string,
  companyId: string,
): Promise<OnboardingProgress> => {
  const tasks = await getOnboardingTasks(profileId, companyId);
  const completed = tasks.filter(
    (t) => t.status === 'done' || t.status === 'skipped',
  ).length;
  return {
    profile_id: profileId,
    tasks,
    total: tasks.length,
    completed,
    complete: tasks.length > 0 && completed === tasks.length,
  };
};

// ---------------------------------------------------------------------------
// Violations — unified feed
// ---------------------------------------------------------------------------

interface ShiftBreachRow {
  id: string;
  profile_id: string;
  company_id: string;
  kind: 'daily_cap' | 'rest' | 'monthly_cap';
  hours: string | number;
  ts: string;
  month?: string | null;
}

/**
 * Compute recent shift-compliance breaches directly from the shifts table.
 * There is no persisted violations table; this is the live view the HR
 * violation feed serves.
 *
 * The thresholds come from the company's own settings so the feed reports
 * against the same limits the auto-scheduler solves against — otherwise a
 * venue that tightened its daily cap would see no violations for shifts the
 * scheduler would now refuse to publish.
 */
const recentShiftBreaches = async (
  companyId: string,
): Promise<ShiftBreachRow[]> => {
  const limits = await getCompanySettings(companyId);
  // Rest breaches only. The daily cap is owned entirely by the day-total query
  // below: a single over-long shift necessarily puts its day's total over the
  // cap too, so checking it here as well reported one breach twice.
  const perShift = await pool.query(
    // shifts stores the assignee as employee_id; the violation feed speaks
    // profile_id, so alias it here. Unassigned shifts cannot breach anyone's
    // limits, so they are excluded.
    `WITH ordered AS (
       SELECT id, employee_id AS profile_id, company_id, time_start, time_end,
              LAG(time_end) OVER (PARTITION BY employee_id ORDER BY time_start) AS prev_end
       FROM shifts
       WHERE company_id = $1
         AND employee_id IS NOT NULL
         AND time_start >= now() - interval '30 days'
     )
     SELECT id, profile_id, company_id, time_start AS ts,
            EXTRACT(EPOCH FROM (time_start - prev_end)) / 3600.0 AS hours,
            'rest' AS kind
     FROM ordered
     WHERE prev_end IS NOT NULL
       AND time_start - prev_end < make_interval(mins => ($2 * 60)::int)
       -- Same rule as the solver: the rest period applies between shifts
       -- on different days in the venue's timezone. A split shift inside
       -- one trading day is not a rest breach, and flagging it would
       -- report violations in rosters the scheduler itself produced.
       AND (prev_end AT TIME ZONE $3)::date
           <> (time_start AT TIME ZONE $3)::date`,
    [companyId, limits.minRestHours, limits.timezone],
  );

  // Daily hours over the cap, summed across a profile's shifts in one local
  // day. This covers both a single over-long shift and a split shift whose
  // parts add up past the cap, which is exactly what the solver constrains.
  const daily = await pool.query(
    `SELECT employee_id AS profile_id, company_id,
            (time_start AT TIME ZONE $3)::date AS local_day,
            SUM(EXTRACT(EPOCH FROM (time_end - time_start)) / 3600.0) AS hours,
            MIN(time_start) AS ts
     FROM shifts
     WHERE company_id = $1
       AND employee_id IS NOT NULL
       AND time_start >= now() - interval '30 days'
     GROUP BY employee_id, company_id, local_day
     HAVING SUM(EXTRACT(EPOCH FROM (time_end - time_start)) / 3600.0) > $2`,
    [companyId, limits.maxDailyHours, limits.timezone],
  );

  // Monthly hours over the company's cap, per profile.
  const monthly = await pool.query(
    `SELECT employee_id AS profile_id, company_id,
            date_trunc('month', time_start) AS month,
            SUM(EXTRACT(EPOCH FROM (time_end - time_start)) / 3600.0) AS hours,
            MAX(time_start) AS ts
     FROM shifts
     WHERE company_id = $1
       AND employee_id IS NOT NULL
       AND time_start >= now() - interval '60 days'
     GROUP BY employee_id, company_id, month
     HAVING SUM(EXTRACT(EPOCH FROM (time_end - time_start)) / 3600.0) > $2`,
    [companyId, limits.maxMonthlyHours],
  );

  const out: ShiftBreachRow[] = [];
  for (const r of perShift.rows) out.push(r as ShiftBreachRow);
  for (const r of daily.rows) {
    out.push({
      id: `daily-${r.profile_id}-${r.local_day}`,
      profile_id: r.profile_id,
      company_id: r.company_id,
      kind: 'daily_cap',
      hours: Number(r.hours),
      ts: r.ts,
    });
  }
  for (const r of monthly.rows) {
    out.push({
      id: `monthly-${r.profile_id}-${r.month}`,
      profile_id: r.profile_id,
      company_id: r.company_id,
      kind: 'monthly_cap',
      hours: Number(r.hours),
      ts: r.ts,
      month: r.month,
    });
  }
  return out;
};

/**
 * Monitor flags (M4). The flagged_sites table exists from 004_monitor.sql but
 * is empty until M4 ships; querying it now keeps the feed schema-stable.
 */
const monitorFlags = async (companyId: string): Promise<ShiftBreachRow[]> => {
  try {
    const { rows } = await pool.query(
      `SELECT id, profile_id, company_id, ts, severity, 'monitor'::text AS kind
       FROM flagged_sites
       WHERE company_id = $1
       ORDER BY ts DESC
       LIMIT 100`,
      [companyId],
    );
    return rows as ShiftBreachRow[];
  } catch {
    // Table not yet migrated — treat as empty.
    return [];
  }
};

const SEVERITY_FOR: Record<string, Violation['severity']> = {
  daily_cap: 'high',
  rest: 'medium',
  monthly_cap: 'high',
  monitor: 'medium',
};

// The limits are configurable per company, so the wording has to quote the
// company's own numbers. A venue on an 8-hour cap being told it breached a
// 12-hour one is a contradiction the manager cannot act on.
const titleFor = (
  kind: string,
  limits: Pick<
    ComplianceLimits,
    'maxDailyHours' | 'maxMonthlyHours' | 'minRestHours'
  >,
): string => {
  switch (kind) {
    case 'daily_cap':
      return `Daily hours exceed ${limits.maxDailyHours}-hour cap`;
    case 'rest':
      return `Less than ${limits.minRestHours} hours rest between shifts`;
    case 'monthly_cap':
      return `Exceeds ${limits.maxMonthlyHours}-hour monthly cap`;
    case 'monitor':
      return 'Flagged site (Monitor)';
    default:
      return 'Shift compliance breach';
  }
};

const detailFor = (
  kind: string,
  hours: number,
  limits: Pick<
    ComplianceLimits,
    'maxDailyHours' | 'maxMonthlyHours' | 'minRestHours'
  >,
): string => {
  switch (kind) {
    case 'daily_cap':
      return `${hours.toFixed(1)}h rostered in one day, cap is ${limits.maxDailyHours}h`;
    case 'rest':
      // hours here is the gap between shifts, not a shift length.
      return `${hours.toFixed(1)}h break, minimum is ${limits.minRestHours}h`;
    case 'monthly_cap':
      return `Monthly hours ${hours.toFixed(1)}h exceeds ${limits.maxMonthlyHours}h cap`;
    default:
      return `${hours.toFixed(1)}h`;
  }
};

export const listViolations = async (
  companyId: string,
  filter: ViolationFilter,
): Promise<Violation[]> => {
  const [shifts, flags, limits] = await Promise.all([
    recentShiftBreaches(companyId),
    monitorFlags(companyId),
    getCompanySettings(companyId),
  ]);

  const out: Violation[] = [];

  for (const r of shifts) {
    out.push({
      id: r.id,
      company_id: r.company_id,
      profile_id: r.profile_id,
      source: 'shift_compliance',
      severity: SEVERITY_FOR[r.kind] ?? 'medium',
      title: titleFor(r.kind, limits),
      detail: detailFor(r.kind, Number(r.hours), limits),
      ts: r.ts,
    });
  }

  for (const f of flags) {
    out.push({
      id: f.id,
      company_id: f.company_id,
      profile_id: f.profile_id,
      source: 'monitor',
      severity:
        (f as { severity?: Violation['severity'] }).severity ?? 'medium',
      title: titleFor('monitor', limits),
      detail: 'Flagged activity site',
      ts: f.ts,
    });
  }

  let filtered = out;
  if (filter.source)
    filtered = filtered.filter((v) => v.source === filter.source);
  if (filter.severity)
    filtered = filtered.filter((v) => v.severity === filter.severity);
  if (filter.profile_id)
    filtered = filtered.filter((v) => v.profile_id === filter.profile_id);

  filtered.sort((a, b) => (a.ts < b.ts ? 1 : -1));
  return filtered;
};
