import { BlocklistService } from '../../../src/services/monitor.service';

const mockListBlocklist = jest.fn();
const mockCreateBlocklist = jest.fn();
const mockUpdateBlocklist = jest.fn();
const mockDeleteBlocklist = jest.fn();

jest.mock('../../../src/data-access/monitor.repository', () => ({
  listBlocklist: (...args: unknown[]) => mockListBlocklist(...args),
  createBlocklist: (...args: unknown[]) => mockCreateBlocklist(...args),
  updateBlocklist: (...args: unknown[]) => mockUpdateBlocklist(...args),
  deleteBlocklist: (...args: unknown[]) => mockDeleteBlocklist(...args),
}));

describe('BlocklistService', () => {
  const companyId = 'comp-1';
  const createdBy = 'admin-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('list', () => {
    it('returns blocklist entries for the company', async () => {
      const entries = [
        {
          id: 'bl-1',
          company_id: companyId,
          pattern: '*.facebook.com',
          category: 'social_media',
          severity: 'medium' as const,
          created_by: createdBy,
          created_at: new Date().toISOString(),
        },
      ];
      mockListBlocklist.mockResolvedValue(entries);

      const result = await BlocklistService.list(companyId);

      expect(result).toEqual(entries);
      expect(mockListBlocklist).toHaveBeenCalledWith(companyId);
    });
  });

  describe('create', () => {
    it('creates a blocklist entry', async () => {
      const entry = {
        id: 'bl-1',
        company_id: companyId,
        pattern: '*.facebook.com',
        category: 'social_media',
        severity: 'medium' as const,
        created_by: createdBy,
        created_at: new Date().toISOString(),
      };
      mockCreateBlocklist.mockResolvedValue(entry);

      const result = await BlocklistService.create(
        companyId,
        createdBy,
        '*.facebook.com',
        'social_media',
        'medium',
      );

      expect(result).toEqual(entry);
      expect(mockCreateBlocklist).toHaveBeenCalledWith(
        companyId,
        '*.facebook.com',
        'social_media',
        'medium',
        createdBy,
      );
    });

    it('defaults category to null when not provided', async () => {
      mockCreateBlocklist.mockResolvedValue({});

      await BlocklistService.create(
        companyId,
        createdBy,
        '*.youtube.com',
        null,
        'high',
      );

      expect(mockCreateBlocklist).toHaveBeenCalledWith(
        companyId,
        '*.youtube.com',
        null,
        'high',
        createdBy,
      );
    });
  });

  describe('update', () => {
    it('updates a blocklist entry', async () => {
      const entry = {
        id: 'bl-1',
        company_id: companyId,
        pattern: '*.twitter.com',
        category: 'social_media',
        severity: 'high' as const,
        created_by: createdBy,
        created_at: new Date().toISOString(),
      };
      mockUpdateBlocklist.mockResolvedValue(entry);

      const result = await BlocklistService.update('bl-1', companyId, {
        pattern: '*.twitter.com',
        severity: 'high',
      });

      expect(result).toEqual(entry);
      expect(mockUpdateBlocklist).toHaveBeenCalledWith('bl-1', companyId, {
        pattern: '*.twitter.com',
        severity: 'high',
      });
    });
  });

  describe('remove', () => {
    it('deletes a blocklist entry', async () => {
      mockDeleteBlocklist.mockResolvedValue(undefined);

      await BlocklistService.remove('bl-1', companyId);

      expect(mockDeleteBlocklist).toHaveBeenCalledWith('bl-1', companyId);
    });
  });
});
