import type { AuthRequest } from '../types/auth-request';
import type { AuditActor } from '../../../shared/types/audit.types';

/** The auto-scheduler, which assigns shifts inside the venue's limits. */
export const SOLVER_ACTOR: AuditActor = {
  kind: 'solver',
  profileId: null,
  apiKeyId: null,
};

/** Anything with no person behind it. */
export const SYSTEM_ACTOR: AuditActor = {
  kind: 'system',
  profileId: null,
  apiKeyId: null,
};

/** A signed-in person, by profile id. */
export const userActor = (profileId: string): AuditActor => ({
  kind: 'user',
  profileId,
  apiKeyId: null,
});

/**
 * Who a request acts as, from the session or API key that authenticated it,
 * never from the body.
 */
export function auditActorOf(req: AuthRequest): AuditActor {
  if (req.user?.id) return userActor(req.user.id);
  if (req.apiKey?.keyId) {
    return { kind: 'api_key', profileId: null, apiKeyId: req.apiKey.keyId };
  }
  return SYSTEM_ACTOR;
}
