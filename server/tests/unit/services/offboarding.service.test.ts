import { OffboardingService } from '../../../src/services/hr.service';

const mockGenerateOffboardingTasks = jest.fn();
const mockGetOffboardingTasks = jest.fn();
const mockUpdateOffboardingTask = jest.fn();

jest.mock('../../../src/data-access/hr.repository', () => ({
  generateOffboardingTasks: (...args: unknown[]) =>
    mockGenerateOffboardingTasks(...args),
  getOffboardingTasks: (...args: unknown[]) =>
    mockGetOffboardingTasks(...args),
  updateOffboardingTask: (...args: unknown[]) =>
    mockUpdateOffboardingTask(...args),
}));

describe('OffboardingService', () => {
  const companyId = 'comp-1';
  const profileId = 'prof-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generate', () => {
    it('generates offboarding tasks for a profile', async () => {
      const tasks = [
        {
          id: 'task-1',
          profile_id: profileId,
          company_id: companyId,
          kind: 'revoke_access',
          status: 'pending',
          created_at: new Date().toISOString(),
        },
      ];
      mockGenerateOffboardingTasks.mockResolvedValue(tasks);

      const result = await OffboardingService.generate(profileId, companyId);

      expect(result).toEqual(tasks);
      expect(mockGenerateOffboardingTasks).toHaveBeenCalledWith(
        profileId,
        companyId,
      );
    });
  });

  describe('list', () => {
    it('returns offboarding tasks for a profile', async () => {
      const tasks = [
        {
          id: 'task-1',
          profile_id: profileId,
          company_id: companyId,
          kind: 'revoke_access',
          status: 'done',
          completed_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        },
      ];
      mockGetOffboardingTasks.mockResolvedValue(tasks);

      const result = await OffboardingService.list(profileId, companyId);

      expect(result).toEqual(tasks);
      expect(mockGetOffboardingTasks).toHaveBeenCalledWith(
        profileId,
        companyId,
      );
    });
  });

  describe('completeTask', () => {
    it('completes an offboarding task', async () => {
      const task = {
        id: 'task-1',
        profile_id: profileId,
        company_id: companyId,
        kind: 'revoke_access',
        status: 'done',
        completed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      mockUpdateOffboardingTask.mockResolvedValue(task);

      const result = await OffboardingService.completeTask(
        'task-1',
        companyId,
        'done',
      );

      expect(result).toEqual(task);
      expect(mockUpdateOffboardingTask).toHaveBeenCalledWith(
        'task-1',
        companyId,
        'done',
      );
    });
  });
});
