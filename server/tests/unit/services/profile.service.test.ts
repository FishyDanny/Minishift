import { ProfileService } from '../../../src/services/hr.service';

const mockGetEnrichedProfile = jest.fn();
const mockUpsertProfileExtension = jest.fn();
const mockUploadDocument = jest.fn();

jest.mock('../../../src/data-access/hr.repository', () => ({
  getEnrichedProfile: (...args: unknown[]) => mockGetEnrichedProfile(...args),
  upsertProfileExtension: (...args: unknown[]) =>
    mockUpsertProfileExtension(...args),
  uploadDocument: (...args: unknown[]) => mockUploadDocument(...args),
}));

describe('ProfileService', () => {
  const companyId = 'comp-1';
  const profileId = 'prof-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('returns an enriched profile', async () => {
      const profile = {
        id: profileId,
        first_name: 'Jane',
        last_name: 'Smith',
        email: 'jane@example.com',
        role: 'employee',
        company_id: companyId,
        extension: {
          emergency_contact: null,
          certifications: [],
          employment_history: [],
          start_date: null,
          end_date: null,
        },
        documents: [],
      };
      mockGetEnrichedProfile.mockResolvedValue(profile);

      const result = await ProfileService.get(profileId, companyId);

      expect(result).toEqual(profile);
      expect(mockGetEnrichedProfile).toHaveBeenCalledWith(
        profileId,
        companyId,
      );
    });

    it('returns null when profile not found', async () => {
      mockGetEnrichedProfile.mockResolvedValue(null);

      const result = await ProfileService.get(profileId, companyId);

      expect(result).toBeNull();
    });
  });

  describe('updateExtension', () => {
    it('updates the profile extension', async () => {
      const extension = {
        profile_id: profileId,
        company_id: companyId,
        emergency_contact: { name: 'John Doe', phone: '0400 000 000' },
        certifications: [],
        employment_history: [],
        start_date: null,
        end_date: null,
      };
      mockUpsertProfileExtension.mockResolvedValue(extension);

      const result = await ProfileService.updateExtension(
        profileId,
        companyId,
        {
          emergency_contact: { name: 'John Doe', phone: '0400 000 000' },
        },
      );

      expect(result).toEqual(extension);
      expect(mockUpsertProfileExtension).toHaveBeenCalledWith(
        profileId,
        companyId,
        { emergency_contact: { name: 'John Doe', phone: '0400 000 000' } },
      );
    });
  });

  describe('uploadDocument', () => {
    it('uploads a document for a profile', async () => {
      const doc = {
        id: 'doc-1',
        profile_id: profileId,
        company_id: companyId,
        type: 'certification',
        storage_path: '/docs/cert.pdf',
        uploaded_at: new Date().toISOString(),
      };
      mockUploadDocument.mockResolvedValue(doc);

      const result = await ProfileService.uploadDocument(
        profileId,
        companyId,
        'cert',
        '/docs/cert.pdf',
      );

      expect(result).toEqual(doc);
      expect(mockUploadDocument).toHaveBeenCalledWith(
        profileId,
        companyId,
        'cert',
        '/docs/cert.pdf',
      );
    });
  });
});
