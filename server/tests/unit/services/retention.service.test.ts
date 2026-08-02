import { RetentionService } from '../../../src/services/monitor.service';

const mockGetRetentionSettings = jest.fn();
const mockUpdateRetentionSettings = jest.fn();
const mockPurgeExpired = jest.fn();

jest.mock('../../../src/data-access/monitor.repository', () => ({
  getRetentionSettings: (...args: unknown[]) =>
    mockGetRetentionSettings(...args),
  updateRetentionSettings: (...args: unknown[]) =>
    mockUpdateRetentionSettings(...args),
  purgeExpired: (...args: unknown[]) => mockPurgeExpired(...args),
}));

describe('RetentionService', () => {
  const companyId = 'comp-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('returns retention settings for the company', async () => {
      const settings = {
        company_id: companyId,
        activity_retention_days: 90,
        screenshot_retention_days: 14,
      };
      mockGetRetentionSettings.mockResolvedValue(settings);

      const result = await RetentionService.get(companyId);

      expect(result).toEqual(settings);
      expect(mockGetRetentionSettings).toHaveBeenCalledWith(companyId);
    });
  });

  describe('update', () => {
    it('updates retention settings', async () => {
      const settings = {
        company_id: companyId,
        activity_retention_days: 180,
        screenshot_retention_days: 30,
      };
      mockUpdateRetentionSettings.mockResolvedValue(settings);

      const result = await RetentionService.update(companyId, {
        activity_retention_days: 180,
        screenshot_retention_days: 30,
      });

      expect(result).toEqual(settings);
      expect(mockUpdateRetentionSettings).toHaveBeenCalledWith(companyId, {
        activity_retention_days: 180,
        screenshot_retention_days: 30,
      });
    });

    it('allows partial updates', async () => {
      mockUpdateRetentionSettings.mockResolvedValue({});

      await RetentionService.update(companyId, {
        activity_retention_days: 60,
      });

      expect(mockUpdateRetentionSettings).toHaveBeenCalledWith(companyId, {
        activity_retention_days: 60,
      });
    });
  });

  describe('purge', () => {
    it('purges expired data and returns counts', async () => {
      const result = { activity: 5, screenshots: 3 };
      mockPurgeExpired.mockResolvedValue(result);

      const purgeResult = await RetentionService.purge();

      expect(purgeResult).toEqual(result);
      expect(mockPurgeExpired).toHaveBeenCalled();
    });
  });
});
