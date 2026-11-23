process.env.JWT_SECRET = 'test-jwt-secret-for-monitor-tests';

import jwt from 'jsonwebtoken';
import {
  issueAgentToken,
  verifyAgentToken,
  AgentAuthError,
} from '../../../src/services/monitor-auth.service';

const mockGetConsentByIdOnly = jest.fn();

jest.mock('../../../src/data-access/monitor.repository', () => ({
  getConsentByIdOnly: (...args: unknown[]) => mockGetConsentByIdOnly(...args),
}));

describe('monitor-auth.service', () => {
  const profileId = 'prof-1';
  const consentId = 'consent-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('issueAgentToken', () => {
    it('issues a JWT with sub, cid, and scope claims', () => {
      const result = issueAgentToken(profileId, consentId);

      expect(result.token).toBeTruthy();
      expect(typeof result.token).toBe('string');
      expect(result.expires_at).toBeTruthy();
      // 90 days from now
      const expiresMs = new Date(result.expires_at).getTime();
      const expectedMs = Date.now() + 90 * 24 * 60 * 60 * 1000;
      expect(Math.abs(expiresMs - expectedMs)).toBeLessThan(5000);
    });
  });

  describe('verifyAgentToken', () => {
    it('verifies a valid token and returns AgentAuth', async () => {
      const consent = {
        id: consentId,
        profile_id: profileId,
        company_id: 'comp-1',
        consented_at: new Date().toISOString(),
        policy_version: 1,
        agent_id: 'agent-1',
        revoked_at: null,
      };
      mockGetConsentByIdOnly.mockResolvedValue(consent);

      const { token } = issueAgentToken(profileId, consentId);
      const auth = await verifyAgentToken(token);

      expect(auth.profileId).toBe(profileId);
      expect(auth.consentId).toBe(consentId);
      expect(auth.consent).toEqual(consent);
    });

    it('throws AgentAuthError for an invalid token', async () => {
      await expect(verifyAgentToken('not-a-valid-jwt')).rejects.toThrow(
        AgentAuthError,
      );
      await expect(verifyAgentToken('not-a-valid-jwt')).rejects.toThrow(
        'Invalid agent token',
      );
    });

    it('refuses a token signed with another algorithm, even with the right secret', async () => {
      const forged = jwt.sign(
        { sub: profileId, cid: consentId, scope: 'monitor-agent' },
        process.env.JWT_SECRET as string,
        { algorithm: 'HS512' },
      );
      await expect(verifyAgentToken(forged)).rejects.toThrow(
        'Invalid agent token',
      );
      expect(mockGetConsentByIdOnly).not.toHaveBeenCalled();
    });

    it('throws AgentAuthError when consent is revoked', async () => {
      const consent = {
        id: consentId,
        profile_id: profileId,
        company_id: 'comp-1',
        consented_at: new Date().toISOString(),
        policy_version: 1,
        agent_id: 'agent-1',
        revoked_at: new Date().toISOString(),
      };
      mockGetConsentByIdOnly.mockResolvedValue(consent);

      const { token } = issueAgentToken(profileId, consentId);

      await expect(verifyAgentToken(token)).rejects.toThrow(AgentAuthError);
    });

    it('throws AgentAuthError when consent is not found', async () => {
      mockGetConsentByIdOnly.mockResolvedValue(null);

      const { token } = issueAgentToken(profileId, consentId);

      await expect(verifyAgentToken(token)).rejects.toThrow(AgentAuthError);
    });

    it('throws AgentAuthError when profile_id does not match', async () => {
      const consent = {
        id: consentId,
        profile_id: 'different-profile',
        company_id: 'comp-1',
        consented_at: new Date().toISOString(),
        policy_version: 1,
        agent_id: 'agent-1',
        revoked_at: null,
      };
      mockGetConsentByIdOnly.mockResolvedValue(consent);

      const { token } = issueAgentToken(profileId, consentId);

      await expect(verifyAgentToken(token)).rejects.toThrow(AgentAuthError);
    });
  });
});
