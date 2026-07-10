import { pool } from '../utils/database';
import type {
  MonitorConsent,
  BlocklistEntry,
  ActivityEvent,
  FlaggedSite,
  Screenshot,
  ProductivityScore,
  MonitorRetentionSettings,
  ConsentRosterRow,
  MonitorDashboard,
  MonitorSeverity,
} from '../../../shared/types/monitor.types';

// ---------------------------------------------------------------------------
// Consents
// ---------------------------------------------------------------------------

export const recordConsent = async (
  profileId: string,
  companyId: string,
  policyVersion: number,
  agentId: string,
): Promise<MonitorConsent> => {
  const { rows } = await pool.query(
    `INSERT INTO monitor_consents (profile_id, company_id, policy_version, agent_id)
     VALUES ($1::uuid, $2, $3, $4)
     RETURNING *`,
    [profileId, companyId, policyVersion, agentId],
  );
  return rows[0] as MonitorConsent;
};

export const getActiveConsent = async (
  profileId: string,
  companyId: string,
): Promise<MonitorConsent | null> => {
  const { rows } = await pool.query(
    `SELECT * FROM monitor_consents
     WHERE profile_id = $1::uuid AND company_id = $2 AND revoked_at IS NULL
     ORDER BY consented_at DESC LIMIT 1`,
    [profileId, companyId],
  );
  return rows.length > 0 ? (rows[0] as MonitorConsent) : null;
};

export const getConsentById = async (
  consentId: string,
  companyId: string,
): Promise<MonitorConsent | null> => {
  const { rows } = await pool.query(
    `SELECT * FROM monitor_consents WHERE id = $1::uuid AND company_id = $2`,
    [consentId, companyId],
  );
  return rows.length > 0 ? (rows[0] as MonitorConsent) : null;
};

/** Lookup a consent by id alone (used by agent-token verify, which doesn't
 *  carry company_id in the token — the consent id is a unique UUID). */
export const getConsentByIdOnly = async (
  consentId: string,
): Promise<MonitorConsent | null> => {
  const { rows } = await pool.query(
    `SELECT * FROM monitor_consents WHERE id = $1::uuid`,
    [consentId],
  );
  return rows.length > 0 ? (rows[0] as MonitorConsent) : null;
};

/** Revoke all active consents for a profile (tied to token rotation/withdrawal). */
export const revokeConsents = async (
  profileId: string,
  companyId: string,
): Promise<void> => {
  await pool.query(
    `UPDATE monitor_consents SET revoked_at = now()
     WHERE profile_id = $1::uuid AND company_id = $2 AND revoked_at IS NULL`,
    [profileId, companyId],
  );
};

/** Consent-roster: every employee with their latest consent status. */
export const consentRoster = async (
  companyId: string,
): Promise<ConsentRosterRow[]> => {
  const { rows } = await pool.query(
    `SELECT p.id AS profile_id, p.first_name, p.last_name, p.role,
            c.consented_at, c.revoked_at,
            (c.id IS NOT NULL AND c.revoked_at IS NULL) AS consented
     FROM profiles p
     LEFT JOIN LATERAL (
       SELECT * FROM monitor_consents
       WHERE profile_id = p.id AND company_id = $1
       ORDER BY consented_at DESC LIMIT 1
     ) c ON true
     WHERE p.company_id = $1
     ORDER BY p.first_name, p.last_name`,
    [companyId],
  );
  return rows as ConsentRosterRow[];
};

// ---------------------------------------------------------------------------
// Blocklists
// ---------------------------------------------------------------------------

export const listBlocklist = async (
  companyId: string,
): Promise<BlocklistEntry[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM blocklists WHERE company_id = $1 ORDER BY created_at DESC`,
    [companyId],
  );
  return rows as BlocklistEntry[];
};

export const createBlocklist = async (
  companyId: string,
  pattern: string,
  category: string | null,
  severity: MonitorSeverity,
  createdBy: string,
): Promise<BlocklistEntry> => {
  const { rows } = await pool.query(
    `INSERT INTO blocklists (company_id, pattern, category, severity, created_by)
     VALUES ($1, $2, $3, $4, $5::uuid) RETURNING *`,
    [companyId, pattern, category, severity, createdBy],
  );
  return rows[0] as BlocklistEntry;
};

export const updateBlocklist = async (
  id: string,
  companyId: string,
  patch: {
    pattern?: string;
    category?: string | null;
    severity?: MonitorSeverity;
  },
): Promise<BlocklistEntry> => {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (patch.pattern !== undefined) {
    params.push(patch.pattern);
    sets.push(`pattern = $${params.length}`);
  }
  if (patch.category !== undefined) {
    params.push(patch.category);
    sets.push(`category = $${params.length}`);
  }
  if (patch.severity !== undefined) {
    params.push(patch.severity);
    sets.push(`severity = $${params.length}`);
  }
  if (sets.length === 0) {
    const r = await pool.query(
      `SELECT * FROM blocklists WHERE id = $1::uuid AND company_id = $2`,
      [id, companyId],
    );
    return r.rows[0] as BlocklistEntry;
  }
  params.push(id, companyId);
  const { rows } = await pool.query(
    `UPDATE blocklists SET ${sets.join(', ')}
     WHERE id = $${params.length - 1}::uuid AND company_id = $${params.length}
     RETURNING *`,
    params,
  );
  if (rows.length === 0) throw new Error('Blocklist entry not found');
  return rows[0] as BlocklistEntry;
};

export const deleteBlocklist = async (
  id: string,
  companyId: string,
): Promise<void> => {
  const { rowCount } = await pool.query(
    `DELETE FROM blocklists WHERE id = $1::uuid AND company_id = $2`,
    [id, companyId],
  );
  if (rowCount === 0) throw new Error('Blocklist entry not found');
};

// ---------------------------------------------------------------------------
// Active shift (drives shift-aware capture)
// ---------------------------------------------------------------------------

export interface ActiveShift {
  id: number;
  time_start: string;
  time_end: string;
}

/** The shift whose window contains `now` for this employee, or null (off-shift). */
export const getActiveShiftForEmployee = async (
  profileId: string,
  companyId: string,
): Promise<ActiveShift | null> => {
  const { rows } = await pool.query(
    `SELECT id, time_start, time_end
     FROM shifts
     WHERE employee_id = $1::uuid AND company_id = $2
       AND time_start <= now() AND time_end >= now()
     ORDER BY time_start DESC LIMIT 1`,
    [profileId, companyId],
  );
  return rows.length > 0 ? (rows[0] as ActiveShift) : null;
};

// ---------------------------------------------------------------------------
// Ingest — activity events / screenshots / flags
// ---------------------------------------------------------------------------

export const insertActivityEvents = async (
  profileId: string,
  companyId: string,
  events: Array<{
    ts: string;
    active_window_title: string | null;
    active_url: string | null;
    duration_ms: number;
    idle_ms: number;
    shift_id: number | null;
  }>,
): Promise<ActivityEvent[]> => {
  if (events.length === 0) return [];
  const values: string[] = [];
  const params: unknown[] = [];
  events.forEach((e, i) => {
    const base = params.length;
    params.push(
      profileId,
      companyId,
      e.shift_id,
      e.ts,
      e.active_window_title,
      e.active_url,
      e.duration_ms,
      e.idle_ms,
    );
    values.push(
      `($${base + 1}::uuid, $${base + 2}, $${base + 3}::bigint, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8})`,
    );
  });
  const { rows } = await pool.query(
    `INSERT INTO activity_events
       (profile_id, company_id, shift_id, ts, active_window_title, active_url, duration_ms, idle_ms)
     VALUES ${values.join(', ')}
     RETURNING *`,
    params,
  );
  return rows as ActivityEvent[];
};

export const insertScreenshot = async (
  profileId: string,
  companyId: string,
  args: {
    activity_event_id: string | null;
    storage_path: string;
    ts: string;
    retention_until: string;
    shift_id: number | null;
  },
): Promise<Screenshot> => {
  const { rows } = await pool.query(
    `INSERT INTO screenshots
       (profile_id, company_id, activity_event_id, storage_path, ts, retention_until)
     VALUES ($1::uuid, $2, $3::uuid, $4, $5, $6) RETURNING *`,
    [
      profileId,
      companyId,
      args.activity_event_id,
      args.storage_path,
      args.ts,
      args.retention_until,
    ],
  );
  return rows[0] as Screenshot;
};

export const insertFlag = async (
  profileId: string,
  companyId: string,
  args: {
    activity_event_id: string | null;
    blocklist_id: string | null;
    ts: string;
    severity: MonitorSeverity;
    shift_id: number | null;
  },
): Promise<FlaggedSite> => {
  const { rows } = await pool.query(
    `INSERT INTO flagged_sites
       (profile_id, company_id, activity_event_id, blocklist_id, ts, severity)
     VALUES ($1::uuid, $2, $3::uuid, $4::uuid, $5, $6) RETURNING *`,
    [
      profileId,
      companyId,
      args.activity_event_id,
      args.blocklist_id,
      args.ts,
      args.severity,
    ],
  );
  return rows[0] as FlaggedSite;
};

// ---------------------------------------------------------------------------
// Retention
// ---------------------------------------------------------------------------

export const getRetentionSettings = async (
  companyId: string,
): Promise<MonitorRetentionSettings> => {
  const { rows } = await pool.query(
    `INSERT INTO monitor_retention_settings (company_id)
     VALUES ($1)
     ON CONFLICT (company_id) DO NOTHING
     RETURNING *`,
    [companyId],
  );
  if (rows.length > 0) return rows[0] as MonitorRetentionSettings;
  const r = await pool.query(
    `SELECT * FROM monitor_retention_settings WHERE company_id = $1`,
    [companyId],
  );
  return r.rows[0] as MonitorRetentionSettings;
};

export const updateRetentionSettings = async (
  companyId: string,
  patch: {
    activity_retention_days?: number;
    screenshot_retention_days?: number;
  },
): Promise<MonitorRetentionSettings> => {
  await getRetentionSettings(companyId); // ensure row
  const sets: string[] = [];
  const params: unknown[] = [];
  if (patch.activity_retention_days !== undefined) {
    params.push(patch.activity_retention_days);
    sets.push(`activity_retention_days = $${params.length}`);
  }
  if (patch.screenshot_retention_days !== undefined) {
    params.push(patch.screenshot_retention_days);
    sets.push(`screenshot_retention_days = $${params.length}`);
  }
  params.push(companyId);
  const { rows } = await pool.query(
    `UPDATE monitor_retention_settings SET ${sets.join(', ')}
     WHERE company_id = $${params.length} RETURNING *`,
    params,
  );
  return rows[0] as MonitorRetentionSettings;
};

/** Purge rows past their retention horizon. Called by the retention job. */
export const purgeExpired = async (): Promise<{
  activity: number;
  screenshots: number;
}> => {
  const a = await pool.query(
    `DELETE FROM activity_events WHERE ts < now() - (SELECT activity_retention_days || ' days' FROM monitor_retention_settings LIMIT 1)::interval`,
  );
  const s = await pool.query(
    `DELETE FROM screenshots WHERE retention_until < now()`,
  );
  return { activity: a.rowCount ?? 0, screenshots: s.rowCount ?? 0 };
};

// ---------------------------------------------------------------------------
// Dashboard reads
// ---------------------------------------------------------------------------

export const getActivityEvents = async (
  profileId: string,
  companyId: string,
  shiftId?: number,
): Promise<ActivityEvent[]> => {
  const params: unknown[] = [profileId, companyId];
  let shiftClause = '';
  if (shiftId) {
    params.push(shiftId);
    shiftClause = ` AND shift_id = $${params.length}::bigint`;
  }
  const { rows } = await pool.query(
    `SELECT * FROM activity_events
     WHERE profile_id = $1::uuid AND company_id = $2${shiftClause}
     ORDER BY ts DESC LIMIT 200`,
    params,
  );
  return rows as ActivityEvent[];
};

export const getFlagged = async (
  profileId: string,
  companyId: string,
): Promise<FlaggedSite[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM flagged_sites
     WHERE profile_id = $1::uuid AND company_id = $2
     ORDER BY ts DESC LIMIT 100`,
    [profileId, companyId],
  );
  return rows as FlaggedSite[];
};

export const getScreenshots = async (
  profileId: string,
  companyId: string,
): Promise<Screenshot[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM screenshots
     WHERE profile_id = $1::uuid AND company_id = $2
       AND retention_until >= now()
     ORDER BY ts DESC LIMIT 100`,
    [profileId, companyId],
  );
  return rows as Screenshot[];
};

export const getLatestProductivity = async (
  profileId: string,
  companyId: string,
): Promise<ProductivityScore | null> => {
  const { rows } = await pool.query(
    `SELECT * FROM productivity_scores
     WHERE profile_id = $1::uuid AND company_id = $2
     ORDER BY computed_at DESC LIMIT 1`,
    [profileId, companyId],
  );
  return rows.length > 0 ? (rows[0] as ProductivityScore) : null;
};

/** Per-consented-employee dashboard (name + recent activity/flags/screenshots/score). */
export const getDashboardForProfile = async (
  profileId: string,
  companyId: string,
): Promise<MonitorDashboard | null> => {
  const { rows } = await pool.query(
    `SELECT id, first_name, last_name FROM profiles WHERE id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
  if (rows.length === 0) return null;
  const p = rows[0];
  const [recent_activity, flagged, screenshots, productivity] =
    await Promise.all([
      getActivityEvents(profileId, companyId),
      getFlagged(profileId, companyId),
      getScreenshots(profileId, companyId),
      getLatestProductivity(profileId, companyId),
    ]);
  return {
    profile_id: p.id,
    first_name: p.first_name,
    last_name: p.last_name,
    recent_activity,
    flagged,
    screenshots,
    productivity,
  };
};

// ---------------------------------------------------------------------------
// Employee self: own data (for export / deletion transparency)
// ---------------------------------------------------------------------------

export const getOwnCapturedData = async (
  profileId: string,
  companyId: string,
): Promise<{
  activity: ActivityEvent[];
  flagged: FlaggedSite[];
  screenshots: Screenshot[];
}> => {
  const [activity, flagged, screenshots] = await Promise.all([
    getActivityEvents(profileId, companyId),
    getFlagged(profileId, companyId),
    getScreenshots(profileId, companyId),
  ]);
  return { activity, flagged, screenshots };
};

/** Right-of-erasure: delete all of a profile's monitor data (cascades via FK). */
export const deleteOwnCapturedData = async (
  profileId: string,
  companyId: string,
): Promise<void> => {
  await pool.query(
    `DELETE FROM activity_events WHERE profile_id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
  await pool.query(
    `DELETE FROM flagged_sites WHERE profile_id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
  await pool.query(
    `DELETE FROM screenshots WHERE profile_id = $1::uuid AND company_id = $2`,
    [profileId, companyId],
  );
};
