import { OnboardingService } from '../../../src/services/hr.service';

const mockGenerateOnboardingTasks = jest.fn();
const mockGetOnboardingProgress = jest.fn();
const mockUpdateOnboardingTask = jest.fn();

jest.mock('../../../src/data-access/hr.repository', () => ({
  generateOnboardingTasks: (...args: unknown[]) =>
    mockGenerateOnboardingTasks(...args),
  getOnboardingProgress: (...args: unknown[]) =>
    mockGetOnboardingProgress(...args),
  updateOnboardingTask: (...args: unknown[]) =>
    mockUpdateOnboardingTask(...args),
}));

describe('OnboardingService', () => {
  const companyId = 'comp-1';
  const profileId = 'prof-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generate', () => {
    it('generates onboarding tasks for a profile', async () => {
      const tasks = [
        {
          id: 'task-1',
          profile_id: profileId,
          company_id: companyId,
          kind: 'acknowledge_policy',
          status: 'pending',
          created_at: new Date().toISOString(),
        },
      ];
      mockGenerateOnboardingTasks.mockResolvedValue(tasks);

      const result = await OnboardingService.generate(profileId, companyId);

      expect(result).toEqual(tasks);
      expect(mockGenerateOnboardingTasks).toHaveBeenCalledWith(
        profileId,
        companyId,
      );
    });
  });

  describe('progress', () => {
    it('returns onboarding progress for a profile', async () => {
      const progress = {
        profile_id: profileId,
        total: 3,
        completed: 1,
        tasks: [],
      };
      mockGetOnboardingProgress.mockResolvedValue(progress);

      const result = await OnboardingService.progress(profileId, companyId);

      expect(result).toEqual(progress);
      expect(mockGetOnboardingProgress).toHaveBeenCalledWith(
        profileId,
        companyId,
      );
    });
  });

  describe('completeTask', () => {
    it('completes an onboarding task', async () => {
      const task = {
        id: 'task-1',
        profile_id: profileId,
        company_id: companyId,
        kind: 'acknowledge_policy',
        status: 'done',
        completed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      mockUpdateOnboardingTask.mockResolvedValue(task);

      const result = await OnboardingService.completeTask(
        'task-1',
        companyId,
        'done',
      );

      expect(result).toEqual(task);
      expect(mockUpdateOnboardingTask).toHaveBeenCalledWith(
        'task-1',
        companyId,
        'done',
      );
    });
  });
});
