/**
 * Monitor module (M4) shared contracts. Per project TS rule: no `any` — only
 * interfaces and enums. Mirrors db/migrations/004_monitor.sql and
 * docs/MONITOR_MODULE.md. Consent-first, shift-bounded; capture is blocked
 * until a monitor_consents row exists and bounded to a scheduled shift.
 */

/** Blocklist severity (DB CHECK constraint). */
export type MonitorSeverity = 'low' | 'medium' | 'high';

/** A consent record — the gate for ALL capture. */
export interface MonitorConsent {
  id: string;
  profile_id: string;
  company_id: string;
  consented_at: string;
  policy_version: number;
  agent_id: string;
  revoked_at: string | null;
}

/** A company blocklist pattern (URL/glob). */
export interface BlocklistEntry {
  id: string;
  company_id: string;
  pattern: string;
  category: string | null;
  severity: MonitorSeverity;
  created_by: string | null;
  created_at: string;
}

/** A captured activity event (active window + url + duration + idle). */
export interface ActivityEvent {
  id: string;
  profile_id: string;
  company_id: string;
  shift_id: number | null;
  ts: string;
  active_window_title: string | null;
  active_url: string | null;
  duration_ms: number;
  idle_ms: number;
}

/** A flagged-site event (blocklist match on an activity event). */
export interface FlaggedSite {
  id: string;
  profile_id: string;
  company_id: string;
  activity_event_id: string | null;
  blocklist_id: string | null;
  ts: string;
  severity: MonitorSeverity;
}

/** A screenshot reference (storage layer TBD — path only, retention-bounded). */
export interface Screenshot {
  id: string;
  profile_id: string;
  company_id: string;
  activity_event_id: string | null;
  storage_path: string | null;
  ts: string;
  retention_until: string;
}

/** A per-shift productivity score (0–100). */
export interface ProductivityScore {
  id: string;
  profile_id: string;
  company_id: string;
  shift_id: number | null;
  active_ms: number;
  idle_ms: number;
  flagged_count: number;
  score: number | null;
  computed_at: string;
}

/** Company retention settings (activity / screenshot days). */
export interface MonitorRetentionSettings {
  company_id: string;
  activity_retention_days: number;
  screenshot_retention_days: number;
}

/** Body for POST /monitor/consent (agent, first run). */
export interface ConsentRequest {
  profile_id: string;
  policy_version: number;
  agent_id: string;
}

/** Response for POST /monitor/consent / /monitor/agent/token — the agent JWT. */
export interface AgentTokenResponse {
  token: string;
  consent_id: string;
  /** ISO expiry. */
  expires_at: string;
}

/** Body for POST /monitor/ingest/events. */
export interface IngestEventsRequest {
  events: Array<
    Pick<
      ActivityEvent,
      'ts' | 'active_window_title' | 'active_url' | 'duration_ms' | 'idle_ms'
    > & {
      shift_id?: number | null;
    }
  >;
}

/** Body for POST /monitor/ingest/screenshot. */
export interface IngestScreenshotRequest {
  ts: string;
  storage_path: string;
  activity_event_id?: string | null;
  shift_id?: number | null;
  /** Screenshot retention in days from company settings (default 14). */
  retention_days?: number;
}

/** Body for POST /monitor/ingest/flag. */
export interface IngestFlagRequest {
  ts: string;
  active_url: string;
  blocklist_id?: string | null;
  severity?: MonitorSeverity;
  shift_id?: number | null;
}

/** Body for POST /monitor/blocklist. */
export interface CreateBlocklistRequest {
  pattern: string;
  category?: string;
  severity?: MonitorSeverity;
}

/** Body for PATCH /monitor/blocklist/:id. */
export interface UpdateBlocklistRequest {
  pattern?: string;
  category?: string | null;
  severity?: MonitorSeverity;
}

/** Body for PATCH /monitor/retention (admin). */
export interface UpdateRetentionRequest {
  activity_retention_days?: number;
  screenshot_retention_days?: number;
}

/** Consent-roster row — who has/hasn't consented. */
export interface ConsentRosterRow {
  profile_id: string;
  first_name: string;
  last_name: string;
  role: string;
  consented: boolean;
  consented_at: string | null;
  revoked_at: string | null;
}

/** Dashboard payload for one consented employee (shift-bounded). */
export interface MonitorDashboard {
  profile_id: string;
  first_name: string;
  last_name: string;
  recent_activity: ActivityEvent[];
  flagged: FlaggedSite[];
  screenshots: Screenshot[];
  productivity: ProductivityScore | null;
}
