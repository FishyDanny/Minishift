import { ScreeningService } from '../../../src/services/hr.service';

const mockCreateScreening = jest.fn();
const mockGetScreenings = jest.fn();

jest.mock('../../../src/data-access/hr.repository', () => ({
  createScreening: (...args: unknown[]) => mockCreateScreening(...args),
  getScreenings: (...args: unknown[]) => mockGetScreenings(...args),
}));

describe('ScreeningService', () => {
  const companyId = 'comp-1';
  const profileId = 'prof-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates a screening record', async () => {
      const screening = {
        id: 'scr-1',
        profile_id: profileId,
        company_id: companyId,
        kind: 'background_check',
        provider_ref: 'checkr-123',
        result: null,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      mockCreateScreening.mockResolvedValue(screening);

      const result = await ScreeningService.create(
        profileId,
        companyId,
        'background',
        'checkr-123',
        null,
        'pending',
      );

      expect(result).toEqual(screening);
      expect(mockCreateScreening).toHaveBeenCalledWith(
        profileId,
        companyId,
        'background',
        'checkr-123',
        null,
        'pending',
      );
    });

    it('creates a screening with a result', async () => {
      const screening = {
        id: 'scr-2',
        profile_id: profileId,
        company_id: companyId,
        kind: 'reference_check',
        provider_ref: null,
        result: 'Passed with notes',
        status: 'complete',
        created_at: new Date().toISOString(),
      };
      mockCreateScreening.mockResolvedValue(screening);

      const result = await ScreeningService.create(
        profileId,
        companyId,
        'reference',
        null,
        'Passed with notes',
        'complete',
      );

      expect(result).toEqual(screening);
    });
  });

  describe('list', () => {
    it('returns screenings for a profile', async () => {
      const screenings = [
        {
          id: 'scr-1',
          profile_id: profileId,
          company_id: companyId,
          kind: 'background_check',
          provider_ref: 'checkr-123',
          result: 'Clear',
          status: 'complete',
          created_at: new Date().toISOString(),
        },
      ];
      mockGetScreenings.mockResolvedValue(screenings);

      const result = await ScreeningService.list(profileId, companyId);

      expect(result).toEqual(screenings);
      expect(mockGetScreenings).toHaveBeenCalledWith(profileId, companyId);
    });

    it('returns empty array when no screenings exist', async () => {
      mockGetScreenings.mockResolvedValue([]);

      const result = await ScreeningService.list(profileId, companyId);

      expect(result).toEqual([]);
    });
  });
});
