import { PolicyService } from '../../../src/services/hr.service';

const mockCreatePolicyDraft = jest.fn();
const mockPublishPolicyVersion = jest.fn();
const mockListPolicies = jest.fn();
const mockPendingPolicyAcks = jest.fn();
const mockAcknowledgePolicy = jest.fn();

jest.mock('../../../src/data-access/hr.repository', () => ({
  createPolicyDraft: (...args: unknown[]) => mockCreatePolicyDraft(...args),
  publishPolicyVersion: (...args: unknown[]) =>
    mockPublishPolicyVersion(...args),
  listPolicies: (...args: unknown[]) => mockListPolicies(...args),
  pendingPolicyAcks: (...args: unknown[]) => mockPendingPolicyAcks(...args),
  acknowledgePolicy: (...args: unknown[]) => mockAcknowledgePolicy(...args),
}));

describe('PolicyService', () => {
  const companyId = 'comp-1';
  const profileId = 'prof-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createDraft', () => {
    it('creates a draft policy and returns it', async () => {
      const policy = {
        id: 'pol-1',
        company_id: companyId,
        title: 'Code of Conduct',
        body: 'Be excellent.',
        version: 1,
        published_at: null,
        superseded_by: null,
        created_at: new Date().toISOString(),
      };
      mockCreatePolicyDraft.mockResolvedValue(policy);

      const result = await PolicyService.createDraft(
        companyId,
        'Code of Conduct',
        'Be excellent.',
      );

      expect(result).toEqual(policy);
      expect(mockCreatePolicyDraft).toHaveBeenCalledWith(
        companyId,
        'Code of Conduct',
        'Be excellent.',
      );
    });
  });

  describe('publish', () => {
    it('publishes a policy version', async () => {
      const policy = {
        id: 'pol-1',
        company_id: companyId,
        title: 'Code of Conduct',
        body: 'Be excellent.',
        version: 1,
        published_at: new Date().toISOString(),
        superseded_by: null,
        created_at: new Date().toISOString(),
      };
      mockPublishPolicyVersion.mockResolvedValue(policy);

      const result = await PolicyService.publish('pol-1', companyId);

      expect(result).toEqual(policy);
      expect(mockPublishPolicyVersion).toHaveBeenCalledWith(
        'pol-1',
        companyId,
      );
    });
  });

  describe('list', () => {
    it('returns policies for the company', async () => {
      const policies = [
        {
          id: 'pol-1',
          company_id: companyId,
          title: 'Code of Conduct',
          body: 'Be excellent.',
          version: 1,
          published_at: new Date().toISOString(),
          superseded_by: null,
          created_at: new Date().toISOString(),
        },
      ];
      mockListPolicies.mockResolvedValue(policies);

      const result = await PolicyService.list(companyId);

      expect(result).toEqual(policies);
      expect(mockListPolicies).toHaveBeenCalledWith(companyId);
    });
  });

  describe('pending', () => {
    it('returns policies pending acknowledgement for a profile', async () => {
      const policies: unknown[] = [];
      mockPendingPolicyAcks.mockResolvedValue(policies);

      const result = await PolicyService.pending(companyId, profileId);

      expect(result).toEqual(policies);
      expect(mockPendingPolicyAcks).toHaveBeenCalledWith(
        companyId,
        profileId,
      );
    });
  });

  describe('acknowledge', () => {
    it('acknowledges a policy for a profile', async () => {
      const ack = {
        id: 'ack-1',
        policy_id: 'pol-1',
        profile_id: profileId,
        company_id: companyId,
        version: 1,
        acknowledged_at: new Date().toISOString(),
      };
      mockAcknowledgePolicy.mockResolvedValue(ack);

      const result = await PolicyService.acknowledge(
        'pol-1',
        profileId,
        companyId,
        1,
      );

      expect(result).toEqual(ack);
      expect(mockAcknowledgePolicy).toHaveBeenCalledWith(
        'pol-1',
        profileId,
        companyId,
        1,
      );
    });

    it('returns null when already acknowledged (idempotent)', async () => {
      mockAcknowledgePolicy.mockResolvedValue(null);

      const result = await PolicyService.acknowledge(
        'pol-1',
        profileId,
        companyId,
        1,
      );

      expect(result).toBeNull();
    });
  });
});
