import { ViolationService } from '../../../src/services/hr.service';

const mockListViolations = jest.fn();

jest.mock('../../../src/data-access/hr.repository', () => ({
  listViolations: (...args: unknown[]) => mockListViolations(...args),
}));

describe('ViolationService', () => {
  const companyId = 'comp-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('list', () => {
    it('returns violations for the company with no filter', async () => {
      const violations = [
        {
          id: 'v-1',
          company_id: companyId,
          profile_id: 'prof-1',
          source: 'shift_compliance',
          severity: 'high',
          description: 'Exceeded 12-hour daily cap',
          created_at: new Date().toISOString(),
        },
      ];
      mockListViolations.mockResolvedValue(violations);

      const result = await ViolationService.list(companyId, {});

      expect(result).toEqual(violations);
      expect(mockListViolations).toHaveBeenCalledWith(companyId, {});
    });

    it('filters violations by source', async () => {
      mockListViolations.mockResolvedValue([]);

      const result = await ViolationService.list(companyId, {
        source: 'monitor',
      });

      expect(result).toEqual([]);
      expect(mockListViolations).toHaveBeenCalledWith(companyId, {
        source: 'monitor',
      });
    });

    it('filters violations by severity', async () => {
      mockListViolations.mockResolvedValue([]);

      const result = await ViolationService.list(companyId, {
        severity: 'high',
      });

      expect(result).toEqual([]);
      expect(mockListViolations).toHaveBeenCalledWith(companyId, {
        severity: 'high',
      });
    });

    it('filters violations by profile', async () => {
      mockListViolations.mockResolvedValue([]);

      const result = await ViolationService.list(companyId, {
        profile_id: 'prof-1',
      });

      expect(result).toEqual([]);
      expect(mockListViolations).toHaveBeenCalledWith(companyId, {
        profile_id: 'prof-1',
      });
    });
  });
});
