import * as monitorRepo from '../data-access/monitor.repository';
import { issueAgentToken, AgentAuth } from './monitor-auth.service';
import type {
  MonitorConsent,
  BlocklistEntry,
  ActivityEvent,
  FlaggedSite,
  Screenshot,
  MonitorRetentionSettings,
  ConsentRosterRow,
  MonitorDashboard,
  MonitorSeverity,
} from '../../../shared/types/monitor.types';

/**
 * Monitor module services (M4). Consent-gated, shift-bounded. Two auth
 * domains share this service: manager/dashboard (session) and agent (agent
 * token) — the controller decides which to call.
 */
export class ConsentService {
  /** First-run consent: record the row, issue the agent token. */
  static async consent(
    profileId: string,
    companyId: string,
    policyVersion: number,
    agentId: string,
  ): Promise<{ consent: MonitorConsent; token: string; expires_at: string }> {
    const consent = await monitorRepo.recordConsent(
      profileId,
      companyId,
      policyVersion,
      agentId,
    );
    const tok = issueAgentToken(profileId, consent.id);
    return { consent, token: tok.token, expires_at: tok.expires_at };
  }

  static async revoke(profileId: string, companyId: string): Promise<void> {
    await monitorRepo.revokeConsents(profileId, companyId);
  }

  static async get(
    profileId: string,
    companyId: string,
  ): Promise<MonitorConsent | null> {
    return monitorRepo.getActiveConsent(profileId, companyId);
  }

  static async roster(companyId: string): Promise<ConsentRosterRow[]> {
    return monitorRepo.consentRoster(companyId);
  }

  /** Rotate: re-issue a token for an existing active consent. */
  static async rotate(
    agent: AgentAuth,
  ): Promise<{ token: string; expires_at: string }> {
    return issueAgentToken(agent.profileId, agent.consentId);
  }
}

export class BlocklistService {
  static list(companyId: string): Promise<BlocklistEntry[]> {
    return monitorRepo.listBlocklist(companyId);
  }
  static create(
    companyId: string,
    createdBy: string,
    pattern: string,
    category: string | null,
    severity: MonitorSeverity,
  ): Promise<BlocklistEntry> {
    return monitorRepo.createBlocklist(
      companyId,
      pattern,
      category,
      severity,
      createdBy,
    );
  }
  static update(
    id: string,
    companyId: string,
    patch: {
      pattern?: string;
      category?: string | null;
      severity?: MonitorSeverity;
    },
  ): Promise<BlocklistEntry> {
    return monitorRepo.updateBlocklist(id, companyId, patch);
  }
  static remove(id: string, companyId: string): Promise<void> {
    return monitorRepo.deleteBlocklist(id, companyId);
  }
}

export class MonitorIngestService {
  /**
   * Receive activity events for a consented, on-shift agent. The controller
   * has already verified consent + agent token; this enforces the shift
   * window (off-shift → 409). Returns inserted rows.
   */
  static async ingestEvents(
    agent: AgentAuth,
    companyId: string,
    events: Array<{
      ts: string;
      active_window_title: string | null;
      active_url: string | null;
      duration_ms: number;
      idle_ms: number;
      shift_id?: number | null;
    }>,
    activeShift: monitorRepo.ActiveShift | null,
  ): Promise<ActivityEvent[]> {
    if (events.length === 0) return [];
    const shiftId = this.resolveShiftId(events, activeShift);
    const enriched = events.map((e) => ({
      ts: e.ts,
      active_window_title: e.active_window_title ?? null,
      active_url: e.active_url ?? null,
      duration_ms: e.duration_ms ?? 0,
      idle_ms: e.idle_ms ?? 0,
      shift_id: shiftId,
    }));
    return monitorRepo.insertActivityEvents(
      agent.profileId,
      companyId,
      enriched,
    );
  }

  static async ingestScreenshot(
    agent: AgentAuth,
    companyId: string,
    args: {
      storage_path: string;
      ts: string;
      activity_event_id?: string | null;
      retention_days?: number;
      shift_id?: number | null;
    },
    activeShift: monitorRepo.ActiveShift | null,
  ): Promise<Screenshot> {
    const retentionDays = args.retention_days ?? 14;
    const retention_until = new Date(
      Date.now() + retentionDays * 24 * 60 * 60 * 1000,
    ).toISOString();
    const shiftId = args.shift_id ?? activeShift?.id ?? null;
    return monitorRepo.insertScreenshot(agent.profileId, companyId, {
      activity_event_id: args.activity_event_id ?? null,
      storage_path: args.storage_path,
      ts: args.ts,
      retention_until,
      shift_id: shiftId,
    });
  }

  static async ingestFlag(
    agent: AgentAuth,
    companyId: string,
    args: {
      ts: string;
      active_url: string;
      blocklist_id?: string | null;
      severity?: MonitorSeverity;
      shift_id?: number | null;
    },
    activeShift: monitorRepo.ActiveShift | null,
  ): Promise<FlaggedSite> {
    const shiftId = args.shift_id ?? activeShift?.id ?? null;
    return monitorRepo.insertFlag(agent.profileId, companyId, {
      activity_event_id: null,
      blocklist_id: args.blocklist_id ?? null,
      ts: args.ts,
      severity: args.severity ?? 'medium',
      shift_id: shiftId,
    });
  }

  /** If the payload names a shift, trust it; else fall back to the live shift. */
  private static resolveShiftId(
    events: Array<{ shift_id?: number | null }>,
    activeShift: monitorRepo.ActiveShift | null,
  ): number | null {
    const explicit = events.find((e) => e.shift_id);
    if (explicit?.shift_id) return explicit.shift_id;
    return activeShift?.id ?? null;
  }
}

export class MonitorDashboardService {
  static forProfile(
    profileId: string,
    companyId: string,
  ): Promise<MonitorDashboard | null> {
    return monitorRepo.getDashboardForProfile(profileId, companyId);
  }
  static activity(
    profileId: string,
    companyId: string,
    shiftId?: number,
  ): Promise<ActivityEvent[]> {
    return monitorRepo.getActivityEvents(profileId, companyId, shiftId);
  }
}

export class RetentionService {
  static get(companyId: string): Promise<MonitorRetentionSettings> {
    return monitorRepo.getRetentionSettings(companyId);
  }
  static update(
    companyId: string,
    patch: {
      activity_retention_days?: number;
      screenshot_retention_days?: number;
    },
  ): Promise<MonitorRetentionSettings> {
    return monitorRepo.updateRetentionSettings(companyId, patch);
  }
  /** Scheduled purge — call from a cron/scheduler tick. */
  static async purge(): Promise<{ activity: number; screenshots: number }> {
    return monitorRepo.purgeExpired();
  }
}

export class MonitorSelfService {
  static own(profileId: string, companyId: string) {
    return monitorRepo.getOwnCapturedData(profileId, companyId);
  }
  static deleteOwn(profileId: string, companyId: string): Promise<void> {
    return monitorRepo.deleteOwnCapturedData(profileId, companyId);
  }
}
