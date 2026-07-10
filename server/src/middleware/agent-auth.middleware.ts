import { Request, Response, NextFunction } from 'express';
import {
  verifyAgentToken,
  AgentAuth,
  AgentAuthError,
} from '../services/monitor-auth.service';
import { getActiveShiftForEmployee } from '../data-access/monitor.repository';

/**
 * Augment Express Request with the agent context set by requireAgentToken.
 * The agent token carries the profile id + consent; the consent row carries
 * the company_id, which is the authoritative tenant for ingest writes.
 */
declare module 'express-serve-static-core' {
  interface Request {
    agent?: AgentAuth;
    activeShift?: { id: number; time_start: string; time_end: string } | null;
  }
}

/**
 * Agent-token auth for Monitor ingest routes (M4). No session cookie — the
 * desktop agent presents its JWT in the Authorization: Bearer header. On
 * success, attaches `req.agent` (AgentAuth) and `req.activeShift` (the shift
 * whose window contains now, or null = off-shift). The controller uses
 * activeShift to refuse off-shift capture with 409.
 */
export async function requireAgentToken(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Agent token required' });
  }
  const token = header.slice(7);
  try {
    const agent = await verifyAgentToken(token);
    req.agent = agent;
    req.activeShift = await getActiveShiftForEmployee(
      agent.profileId,
      agent.consent.company_id,
    );
    next();
  } catch (err) {
    if (err instanceof AgentAuthError) {
      return res.status(403).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Agent auth failed' });
  }
}
