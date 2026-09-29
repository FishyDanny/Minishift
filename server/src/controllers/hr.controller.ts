import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { Role } from '../../../shared/types/user.types';
import {
  PolicyService,
  OnboardingService,
  OffboardingService,
  ScreeningService,
  ProfileService,
  ViolationService,
} from '../services/hr.service';
import type {
  ViolationSource,
  ViolationSeverity,
  DocumentType,
  HrTaskStatus,
  ScreeningKind,
  ScreeningStatus,
} from '../../../shared/types/hr.types';
import { inCompany } from '../data-access/tenancy.repository';
import { respondNotFound } from '../utils/tenant';

/**
 * Managers + admins can act on anyone in their company; employees only on
 * self. "In their company" is checked, not assumed: the writes below stamp the
 * caller's company on whatever profile id they are given, and the extension
 * upsert keys on profile_id alone, so a foreign id used to reach another
 * company's staff record. A profile elsewhere is a 404, like a missing one.
 */
const canAccessProfile = async (
  req: AuthRequest,
  res: Response,
  profileId: string,
): Promise<boolean> => {
  const user = req.user;
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }
  const isManager = user.role === Role.Manager || user.role === Role.Admin;
  if (!isManager && user.id !== profileId) {
    res
      .status(403)
      .json({ error: 'Forbidden: can only access your own record' });
    return false;
  }
  return profileInCompany(req, res, profileId);
};

/** The profile id names someone in the caller's company; 404 otherwise. */
const profileInCompany = async (
  req: AuthRequest,
  res: Response,
  profileId: string | undefined,
): Promise<boolean> => {
  if (await inCompany('profiles', profileId, req.user!.company_id)) {
    return true;
  }
  respondNotFound(res, 'Profile not found');
  return false;
};

const isAdmin = (req: AuthRequest): boolean => req.user?.role === Role.Admin;

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

const fail = (res: Response, error: unknown, status = 400) => {
  const message =
    error instanceof Error ? error.message : 'An unexpected error occurred';
  res.status(status).json({ success: false, error: message });
};

// --- Policies -------------------------------------------------------------

export async function createPolicy(req: AuthRequest, res: Response) {
  if (!isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
  const { title, body } = req.body ?? {};
  if (!title || !body)
    return res.status(400).json({ error: 'title and body are required' });
  try {
    const policy = await PolicyService.createDraft(
      req.user!.company_id,
      title,
      body,
    );
    ok(res, policy, 201);
  } catch (e) {
    fail(res, e);
  }
}

export async function publishPolicy(req: AuthRequest, res: Response) {
  if (!isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
  const { id } = req.params;
  try {
    const policy = await PolicyService.publish(id, req.user!.company_id);
    ok(res, policy);
  } catch (e) {
    fail(
      res,
      e,
      e instanceof Error && e.message === 'Policy not found' ? 404 : 400,
    );
  }
}

export async function listPolicies(req: AuthRequest, res: Response) {
  try {
    const policies = await PolicyService.list(req.user!.company_id);
    ok(res, policies);
  } catch (e) {
    fail(res, e);
  }
}

export async function pendingPolicies(req: AuthRequest, res: Response) {
  try {
    const policies = await PolicyService.pending(
      req.user!.company_id,
      req.user!.id,
    );
    ok(res, policies);
  } catch (e) {
    fail(res, e);
  }
}

export async function acknowledgePolicy(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const { policy_version } = req.body ?? {};
  if (typeof policy_version !== 'number') {
    return res.status(400).json({ error: 'policy_version is required' });
  }
  try {
    // Idempotent: an employee acknowledges a policy for themselves.
    const ack = await PolicyService.acknowledge(
      id,
      req.user!.id,
      req.user!.company_id,
      policy_version,
    );
    ok(res, ack, ack ? 201 : 200);
  } catch (e) {
    fail(res, e);
  }
}

// --- Onboarding -----------------------------------------------------------

export async function getOnboarding(req: AuthRequest, res: Response) {
  const { profileId } = req.params;
  if (!(await canAccessProfile(req, res, profileId))) return;
  // Ensure a checklist exists (idempotent) so a fresh join has tasks.
  await OnboardingService.generate(profileId, req.user!.company_id).catch(
    () => undefined,
  );
  try {
    const progress = await OnboardingService.progress(
      profileId,
      req.user!.company_id,
    );
    ok(res, progress);
  } catch (e) {
    fail(res, e);
  }
}

export async function completeOnboardingTask(req: AuthRequest, res: Response) {
  const { taskId } = req.params;
  const { status } = req.body ?? {};
  if (!status) return res.status(400).json({ error: 'status is required' });
  try {
    const task = await OnboardingService.completeTask(
      taskId,
      req.user!.company_id,
      status as HrTaskStatus,
    );
    // An employee may only complete their own tasks — enforce against the returned profile.
    const isManager =
      req.user!.role === Role.Manager || req.user!.role === Role.Admin;
    if (!isManager && task.profile_id !== req.user!.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    ok(res, task);
  } catch (e) {
    fail(
      res,
      e,
      e instanceof Error && e.message === 'Onboarding task not found'
        ? 404
        : 400,
    );
  }
}

// --- Offboarding ----------------------------------------------------------

export async function createOffboarding(req: AuthRequest, res: Response) {
  const { profileId } = req.params;
  if (req.user!.role !== Role.Manager && req.user!.role !== Role.Admin) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  if (!(await profileInCompany(req, res, profileId))) return;
  try {
    const tasks = await OffboardingService.generate(
      profileId,
      req.user!.company_id,
    );
    ok(res, tasks, 201);
  } catch (e) {
    fail(res, e);
  }
}

export async function completeOffboardingTask(req: AuthRequest, res: Response) {
  const { taskId } = req.params;
  const { status } = req.body ?? {};
  if (!status) return res.status(400).json({ error: 'status is required' });
  if (req.user!.role !== Role.Manager && req.user!.role !== Role.Admin) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const task = await OffboardingService.completeTask(
      taskId,
      req.user!.company_id,
      status as HrTaskStatus,
    );
    ok(res, task);
  } catch (e) {
    fail(
      res,
      e,
      e instanceof Error && e.message === 'Offboarding task not found'
        ? 404
        : 400,
    );
  }
}

// --- Screenings -----------------------------------------------------------

export async function createScreening(req: AuthRequest, res: Response) {
  if (req.user!.role !== Role.Manager && req.user!.role !== Role.Admin) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const { profile_id, kind, provider_ref, result, status } = req.body ?? {};
  if (!profile_id || !kind) {
    return res.status(400).json({ error: 'profile_id and kind are required' });
  }
  if (!(await profileInCompany(req, res, profile_id))) return;
  try {
    const screening = await ScreeningService.create(
      profile_id,
      req.user!.company_id,
      kind as ScreeningKind,
      provider_ref ?? null,
      result ?? null,
      (status ?? 'pending') as ScreeningStatus,
    );
    ok(res, screening, 201);
  } catch (e) {
    fail(res, e);
  }
}

export async function getScreenings(req: AuthRequest, res: Response) {
  const { profileId } = req.params;
  if (!(await canAccessProfile(req, res, profileId))) return;
  try {
    const screenings = await ScreeningService.list(
      profileId,
      req.user!.company_id,
    );
    ok(res, screenings);
  } catch (e) {
    fail(res, e);
  }
}

// --- Enriched profile + documents ------------------------------------------

export async function getProfile(req: AuthRequest, res: Response) {
  const { id } = req.params;
  if (!(await canAccessProfile(req, res, id))) return;
  try {
    const profile = await ProfileService.get(id, req.user!.company_id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    ok(res, profile);
  } catch (e) {
    fail(res, e);
  }
}

export async function updateProfileExtension(req: AuthRequest, res: Response) {
  const { id } = req.params;
  if (!(await canAccessProfile(req, res, id))) return;
  try {
    const ext = await ProfileService.updateExtension(
      id,
      req.user!.company_id,
      req.body ?? {},
    );
    ok(res, ext);
  } catch (e) {
    fail(res, e);
  }
}

export async function uploadDocument(req: AuthRequest, res: Response) {
  const { id } = req.params;
  if (!(await canAccessProfile(req, res, id))) return;
  const { type, storage_path } = req.body ?? {};
  if (!type || !storage_path) {
    return res
      .status(400)
      .json({ error: 'type and storage_path are required' });
  }
  try {
    const doc = await ProfileService.uploadDocument(
      id,
      req.user!.company_id,
      type as DocumentType,
      storage_path,
    );
    ok(res, doc, 201);
  } catch (e) {
    fail(res, e);
  }
}

// --- Violations ------------------------------------------------------------

export async function listViolations(req: AuthRequest, res: Response) {
  if (req.user!.role !== Role.Manager && req.user!.role !== Role.Admin) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const { source, severity, profile_id } = req.query ?? {};
    const violations = await ViolationService.list(req.user!.company_id, {
      source: source as ViolationSource | undefined,
      severity: severity as ViolationSeverity | undefined,
      profile_id: profile_id as string | undefined,
    });
    ok(res, violations);
  } catch (e) {
    fail(res, e);
  }
}
