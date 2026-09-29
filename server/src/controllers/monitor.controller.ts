import { Request, Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { Role } from '../../../shared/types/user.types';
import {
  ConsentService,
  BlocklistService,
  MonitorIngestService,
  MonitorDashboardService,
  RetentionService,
  MonitorSelfService,
} from '../services/monitor.service';
import type { MonitorSeverity } from '../../../shared/types/monitor.types';

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });
const fail = (res: Response, error: unknown, status = 400) => {
  const message =
    error instanceof Error ? error.message : 'An unexpected error occurred';
  res.status(status).json({ success: false, error: message });
};
const isManager = (r: AuthRequest) =>
  r.user?.role === Role.Manager || r.user?.role === Role.Admin;

// ============ Agent routes =================================================
// Consent is made with the employee's session; everything after it uses the
// agent token and no session.

/**
 * First-run consent from the desktop agent, made with the employee's own
 * session. The consenting profile and its company always come from the
 * session. A body that names a different profile or company is refused rather
 * than silently corrected, so a client bug cannot record consent for the
 * wrong person.
 */
export async function agentConsent(req: AuthRequest, res: Response) {
  const user = req.user;
  if (!user?.id || !user.company_id) {
    return res.status(401).json({ error: 'Sign in to give consent' });
  }
  const { profile_id, company_id, policy_version, agent_id } = req.body ?? {};
  if (!policy_version || !agent_id) {
    return res
      .status(400)
      .json({ error: 'policy_version and agent_id are required' });
  }
  if (
    (profile_id !== undefined && profile_id !== user.id) ||
    (company_id !== undefined && company_id !== user.company_id)
  ) {
    return res
      .status(403)
      .json({ error: 'You can only give consent for your own account' });
  }
  try {
    const result = await ConsentService.consent(
      user.id,
      user.company_id,
      policy_version,
      agent_id,
    );
    res.status(201).json({
      success: true,
      token: result.token,
      consent_id: result.consent.id,
      expires_at: result.expires_at,
    });
  } catch (e) {
    fail(res, e);
  }
}

export async function agentActiveShift(req: Request, res: Response) {
  // requireAgentToken already set req.agent + req.activeShift.
  res.json({ success: true, active_shift: req.activeShift });
}

export async function agentRotateToken(req: Request, res: Response) {
  try {
    const t = await ConsentService.rotate(req.agent!);
    res.json({ success: true, token: t.token, expires_at: t.expires_at });
  } catch (e) {
    fail(res, e);
  }
}

export async function agentIngestEvents(req: Request, res: Response) {
  if (!req.activeShift) {
    return res
      .status(409)
      .json({ error: 'Off-shift: capture is bounded to scheduled shifts' });
  }
  const events = req.body?.events;
  if (!Array.isArray(events)) {
    return res.status(400).json({ error: 'events[] is required' });
  }
  try {
    const inserted = await MonitorIngestService.ingestEvents(
      req.agent!,
      req.agent!.consent.company_id,
      events,
      req.activeShift,
    );
    ok(res, inserted, 201);
  } catch (e) {
    fail(res, e);
  }
}

export async function agentIngestScreenshot(req: Request, res: Response) {
  if (!req.activeShift) {
    return res
      .status(409)
      .json({ error: 'Off-shift: capture is bounded to scheduled shifts' });
  }
  const { ts, storage_path, activity_event_id, retention_days } =
    req.body ?? {};
  if (!ts || !storage_path) {
    return res.status(400).json({ error: 'ts and storage_path are required' });
  }
  try {
    const shot = await MonitorIngestService.ingestScreenshot(
      req.agent!,
      req.agent!.consent.company_id,
      { storage_path, ts, activity_event_id, retention_days },
      req.activeShift,
    );
    ok(res, shot, 201);
  } catch (e) {
    fail(res, e);
  }
}

export async function agentIngestFlag(req: Request, res: Response) {
  if (!req.activeShift) {
    return res
      .status(409)
      .json({ error: 'Off-shift: capture is bounded to scheduled shifts' });
  }
  const { ts, active_url, blocklist_id, severity } = req.body ?? {};
  if (!ts || !active_url) {
    return res.status(400).json({ error: 'ts and active_url are required' });
  }
  try {
    const flag = await MonitorIngestService.ingestFlag(
      req.agent!,
      req.agent!.consent.company_id,
      { ts, active_url, blocklist_id, severity: severity as MonitorSeverity },
      req.activeShift,
    );
    ok(res, flag, 201);
  } catch (e) {
    fail(res, e);
  }
}

// ============ Manager / dashboard routes (session) ======================

export async function getDashboard(req: AuthRequest, res: Response) {
  if (!isManager(req)) return res.status(403).json({ error: 'Forbidden' });
  const { profileId } = req.query;
  if (!profileId)
    return res.status(400).json({ error: 'profileId is required' });
  try {
    const dash = await MonitorDashboardService.forProfile(
      profileId as string,
      req.user!.company_id,
    );
    if (!dash) return res.status(404).json({ error: 'Not found' });
    ok(res, dash);
  } catch (e) {
    fail(res, e);
  }
}

export async function getActivity(req: AuthRequest, res: Response) {
  if (!isManager(req)) return res.status(403).json({ error: 'Forbidden' });
  const { profileId } = req.params;
  const shiftId = req.query.shift_id ? Number(req.query.shift_id) : undefined;
  try {
    const events = await MonitorDashboardService.activity(
      profileId,
      req.user!.company_id,
      shiftId,
    );
    ok(res, events);
  } catch (e) {
    fail(res, e);
  }
}

export async function getProductivity(req: AuthRequest, res: Response) {
  if (!isManager(req)) return res.status(403).json({ error: 'Forbidden' });
  // Aggregate: latest productivity score per consented employee.
  try {
    const roster = await ConsentService.roster(req.user!.company_id);
    const consented = roster.filter((r) => r.consented);
    ok(res, { monitored: consented.length, total: roster.length });
  } catch (e) {
    fail(res, e);
  }
}

export async function getConsentRoster(req: AuthRequest, res: Response) {
  if (!isManager(req)) return res.status(403).json({ error: 'Forbidden' });
  try {
    const [roster, retention] = await Promise.all([
      ConsentService.roster(req.user!.company_id),
      RetentionService.get(req.user!.company_id),
    ]);
    ok(res, { roster, retention });
  } catch (e) {
    fail(res, e);
  }
}

export async function updateRetention(req: AuthRequest, res: Response) {
  if (req.user!.role !== Role.Admin)
    return res.status(403).json({ error: 'Forbidden' });
  try {
    const r = await RetentionService.update(
      req.user!.company_id,
      req.body ?? {},
    );
    ok(res, r);
  } catch (e) {
    fail(res, e);
  }
}

// --- Blocklist ---

export async function listBlocklist(req: AuthRequest, res: Response) {
  if (!isManager(req)) return res.status(403).json({ error: 'Forbidden' });
  try {
    ok(res, await BlocklistService.list(req.user!.company_id));
  } catch (e) {
    fail(res, e);
  }
}

export async function createBlocklist(req: AuthRequest, res: Response) {
  if (req.user!.role !== Role.Admin)
    return res.status(403).json({ error: 'Forbidden' });
  const { pattern, category, severity } = req.body ?? {};
  if (!pattern) return res.status(400).json({ error: 'pattern is required' });
  try {
    const entry = await BlocklistService.create(
      req.user!.company_id,
      req.user!.id,
      pattern,
      category ?? null,
      (severity ?? 'medium') as MonitorSeverity,
    );
    ok(res, entry, 201);
  } catch (e) {
    fail(res, e);
  }
}

export async function updateBlocklistEntry(req: AuthRequest, res: Response) {
  if (req.user!.role !== Role.Admin)
    return res.status(403).json({ error: 'Forbidden' });
  try {
    const entry = await BlocklistService.update(
      req.params.id,
      req.user!.company_id,
      req.body ?? {},
    );
    ok(res, entry);
  } catch (e) {
    fail(
      res,
      e,
      e instanceof Error && e.message === 'Blocklist entry not found'
        ? 404
        : 400,
    );
  }
}

export async function deleteBlocklistEntry(req: AuthRequest, res: Response) {
  if (req.user!.role !== Role.Admin)
    return res.status(403).json({ error: 'Forbidden' });
  try {
    await BlocklistService.remove(req.params.id, req.user!.company_id);
    ok(res, { deleted: true });
  } catch (e) {
    fail(
      res,
      e,
      e instanceof Error && e.message === 'Blocklist entry not found'
        ? 404
        : 400,
    );
  }
}

// --- Employee self (transparency + right of erasure) ---

export async function getSelf(req: AuthRequest, res: Response) {
  try {
    const [data, consent, retention] = await Promise.all([
      MonitorSelfService.own(req.user!.id, req.user!.company_id),
      ConsentService.get(req.user!.id, req.user!.company_id),
      RetentionService.get(req.user!.company_id),
    ]);
    ok(res, { ...data, consent, retention });
  } catch (e) {
    fail(res, e);
  }
}

export async function revokeSelfConsent(req: AuthRequest, res: Response) {
  try {
    await ConsentService.revoke(req.user!.id, req.user!.company_id);
    ok(res, { revoked: true });
  } catch (e) {
    fail(res, e);
  }
}

export async function exportSelf(req: AuthRequest, res: Response) {
  try {
    const data = await MonitorSelfService.own(
      req.user!.id,
      req.user!.company_id,
    );
    // JSON export (storage layer TBD — a zip of screenshot files is a future
    // enhancement once storage is chosen). Returns all captured metadata.
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="minishift-monitor-export.json"',
    );
    res.json({ success: true, profile_id: req.user!.id, data });
  } catch (e) {
    fail(res, e);
  }
}

export async function deleteSelf(req: AuthRequest, res: Response) {
  try {
    await MonitorSelfService.deleteOwn(req.user!.id, req.user!.company_id);
    ok(res, { deleted: true });
  } catch (e) {
    fail(res, e);
  }
}
