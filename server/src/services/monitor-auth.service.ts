import jwt, { SignOptions } from 'jsonwebtoken';
import { getConsentByIdOnly } from '../data-access/monitor.repository';
import { JWT_ALGORITHM } from '../utils/jwt-algorithm';
import type { MonitorConsent } from '../../../shared/types/monitor.types';

/**
 * Agent-token issuance + verification for the Monitor module (M4).
 *
 * Design: the agent token is a self-signed JWT (JWT_SECRET) carrying
 * { sub: profileId, cid: consentId, scope: 'monitor-agent' }, with a long
 * expiry (90d). It is NOT a session — there is no Redis jti — so it survives
 * agent restarts. Consent is the source of truth for revocation: on verify we
 * re-load the monitor_consents row and reject if it is missing or revoked.
 * "Rotation tied to consent revocation" = revokeConsents invalidates every
 * outstanding token for that profile (stateless JWT becomes unverified).
 *
 * This reuses the project JWT_SECRET (no new secret); the token is distinct
 * from the user session token by its `scope` claim.
 */

const AGENT_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days

interface AgentTokenPayload {
  sub: string;
  cid: string;
  scope: 'monitor-agent';
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return secret;
};

export interface AgentAuth {
  profileId: string;
  consentId: string;
  consent: MonitorConsent;
}

/** Issue an agent token bound to a freshly-recorded (or existing) consent. */
export function issueAgentToken(
  profileId: string,
  consentId: string,
): {
  token: string;
  expires_at: string;
} {
  const payload: AgentTokenPayload = {
    sub: profileId,
    cid: consentId,
    scope: 'monitor-agent',
  };
  const signOptions: SignOptions = {
    algorithm: JWT_ALGORITHM,
    expiresIn: AGENT_TTL_SECONDS,
  };
  const token = jwt.sign(payload, getJwtSecret(), signOptions);
  const expires_at = new Date(
    Date.now() + AGENT_TTL_SECONDS * 1000,
  ).toISOString();
  return { token, expires_at };
}

/**
 * Verify an agent token AND its consent. Throws on invalid/revoked consent.
 * The consent row's company_id is the authoritative tenant for ingest.
 */
export async function verifyAgentToken(token: string): Promise<AgentAuth> {
  let decoded: AgentTokenPayload;
  try {
    decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
    }) as AgentTokenPayload;
  } catch {
    throw new AgentAuthError('Invalid agent token');
  }
  if (decoded.scope !== 'monitor-agent') {
    throw new AgentAuthError('Wrong token scope');
  }
  const consent = await getConsentByIdOnly(decoded.cid);
  if (
    !consent ||
    consent.profile_id !== decoded.sub ||
    consent.revoked_at !== null
  ) {
    throw new AgentAuthError('Consent not found or revoked');
  }
  return {
    profileId: consent.profile_id,
    consentId: consent.id,
    consent,
  };
}

export class AgentAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AgentAuthError';
  }
}
