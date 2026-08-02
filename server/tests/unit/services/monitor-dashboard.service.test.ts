import { MonitorDashboardService } from '../../../src/services/monitor.service';

const mockGetDashboardForProfile = jest.fn();
const mockGetActivityEvents = jest.fn();

jest.mock('../../../src/data-access/monitor.repository', () => ({
  getDashboardForProfile: (...args: unknown[]) =>
    mockGetDashboardForProfile(...args),
  getActivityEvents: (...args: unknown[]) => mockGetActivityEvents(...args),
}));

describe('MonitorDashboardService', () => {
  const companyId = 'comp-1';
  const profileId = 'prof-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('forProfile', () => {
    it('returns the dashboard for a profile', async () => {
      const dashboard = {
        profile_id: profileId,
        first_name: 'Jane',
        last_name: 'Smith',
        consented: true,
        current_shift: {
          id: 1,
          time_start: new Date().toISOString(),
          time_end: new Date(Date.now() + 3600000).toISOString(),
        },
        activity: [],
        screenshots: [],
        flags: [],
        productivity: null,
      };
      mockGetDashboardForProfile.mockResolvedValue(dashboard);

      const result = await MonitorDashboardService.forProfile(
        profileId,
        companyId,
      );

      expect(result).toEqual(dashboard);
      expect(mockGetDashboardForProfile).toHaveBeenCalledWith(
        profileId,
        companyId,
      );
    });

    it('returns null when profile not found', async () => {
      mockGetDashboardForProfile.mockResolvedValue(null);

      const result = await MonitorDashboardService.forProfile(
        profileId,
        companyId,
      );

      expect(result).toBeNull();
    });
  });

  describe('activity', () => {
    it('returns activity events for a profile', async () => {
      const events = [
        {
          id: 'evt-1',
          profile_id: profileId,
          company_id: companyId,
          shift_id: 1,
          ts: new Date().toISOString(),
          active_window_title: 'VS Code',
          active_url: null,
          duration_ms: 5000,
          idle_ms: 0,
        },
      ];
      mockGetActivityEvents.mockResolvedValue(events);

      const result = await MonitorDashboardService.activity(
        profileId,
        companyId,
      );

      expect(result).toEqual(events);
      expect(mockGetActivityEvents).toHaveBeenCalledWith(
        profileId,
        companyId,
        undefined,
      );
    });

    it('filters activity by shift id', async () => {
      mockGetActivityEvents.mockResolvedValue([]);

      await MonitorDashboardService.activity(profileId, companyId, 42);

      expect(mockGetActivityEvents).toHaveBeenCalledWith(
        profileId,
        companyId,
        42,
      );
    });
  });
});
