import { ConsentService } from '../../../src/services/monitor.service';

const mockRecordConsent = jest.fn();
const mockRevokeConsents = jest.fn();
const mockGetActiveConsent = jest.fn();
const mockConsentRoster = jest.fn();

jest.mock('../../../src/data-access/monitor.repository', () => ({
  recordConsent: (...args: unknown[]) => mockRecordConsent(...args),
  revokeConsents: (...args: unknown[]) => mockRevokeConsents(...args),
  getActiveConsent: (...args: unknown[]) => mockGetActiveConsent(...args),
  consentRoster: (...args: unknown[]) => mockConsentRoster(...args),
}));

// The issueAgentToken function is imported from monitor-auth.service which
// uses JWT_SECRET. Set it for the test.
process.env.JWT_SECRET = 'test-jwt-secret-for-monitor-tests';

describe('ConsentService', () => {
  const companyId = 'comp-1';
  const profileId = 'prof-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('consent', () => {
    it('records consent and issues an agent token', async () => {
      const consent = {
        id: 'consent-1',
        profile_id: profileId,
        company_id: companyId,
        consented_at: new Date().toISOString(),
        policy_version: 1,
        agent_id: 'agent-1',
        revoked_at: null,
      };
      mockRecordConsent.mockResolvedValue(consent);

      const result = await ConsentService.consent(
        profileId,
        companyId,
        1,
        'agent-1',
      );

      expect(result.consent).toEqual(consent);
      expect(result.token).toBeTruthy();
      expect(result.expires_at).toBeTruthy();
      expect(mockRecordConsent).toHaveBeenCalledWith(
        profileId,
        companyId,
        1,
        'agent-1',
      );
    });
  });

  describe('revoke', () => {
    it('revokes all consents for a profile', async () => {
      mockRevokeConsents.mockResolvedValue(undefined);

      await ConsentService.revoke(profileId, companyId);

      expect(mockRevokeConsents).toHaveBeenCalledWith(profileId, companyId);
    });
  });

  describe('get', () => {
    it('returns the active consent for a profile', async () => {
      const consent = {
        id: 'consent-1',
        profile_id: profileId,
        company_id: companyId,
        consented_at: new Date().toISOString(),
        policy_version: 1,
        agent_id: 'agent-1',
        revoked_at: null,
      };
      mockGetActiveConsent.mockResolvedValue(consent);

      const result = await ConsentService.get(profileId, companyId);

      expect(result).toEqual(consent);
      expect(mockGetActiveConsent).toHaveBeenCalledWith(profileId, companyId);
    });

    it('returns null when no active consent exists', async () => {
      mockGetActiveConsent.mockResolvedValue(null);

      const result = await ConsentService.get(profileId, companyId);

      expect(result).toBeNull();
    });
  });

  describe('roster', () => {
    it('returns the consent roster for a company', async () => {
      const roster = [
        {
          profile_id: profileId,
          first_name: 'Jane',
          last_name: 'Smith',
          consented: true,
          consented_at: new Date().toISOString(),
          revoked_at: null,
        },
      ];
      mockConsentRoster.mockResolvedValue(roster);

      const result = await ConsentService.roster(companyId);

      expect(result).toEqual(roster);
      expect(mockConsentRoster).toHaveBeenCalledWith(companyId);
    });
  });
});
