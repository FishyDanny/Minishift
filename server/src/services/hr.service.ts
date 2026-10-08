import * as hrRepo from '../data-access/hr.repository';
import { CalendarFeedService } from './calendar-feed.service';
import type {
  OnboardingTask,
  OffboardingTask,
  Screening,
  EnrichedProfile,
  OnboardingProgress,
  Violation,
  ViolationFilter,
  HrTaskStatus,
  ScreeningKind,
  ScreeningStatus,
  ProfileExtension,
} from '../../../shared/types/hr.types';

/**
 * HR module services (M3). Thin orchestration over hr.repository — keeps the
 * same shape as the existing modules (TemplateService etc.). Tenancy is
 * enforced by passing company_id (from req.user) into every repo call.
 */
export class OnboardingService {
  static generate(
    profileId: string,
    companyId: string,
  ): Promise<OnboardingTask[]> {
    return hrRepo.generateOnboardingTasks(profileId, companyId);
  }
  static progress(
    profileId: string,
    companyId: string,
  ): Promise<OnboardingProgress> {
    return hrRepo.getOnboardingProgress(profileId, companyId);
  }
  static completeTask(
    taskId: string,
    companyId: string,
    status: HrTaskStatus,
  ): Promise<OnboardingTask> {
    return hrRepo.updateOnboardingTask(taskId, companyId, status);
  }
}

export class OffboardingService {
  static generate(
    profileId: string,
    companyId: string,
  ): Promise<OffboardingTask[]> {
    return hrRepo.generateOffboardingTasks(profileId, companyId);
  }
  static list(
    profileId: string,
    companyId: string,
  ): Promise<OffboardingTask[]> {
    return hrRepo.getOffboardingTasks(profileId, companyId);
  }
  /**
   * Updates one checklist task. Finishing "Revoke system access" also ends the
   * leaver's calendar feed (#5): the feed link works without a login, so
   * revoking access has to close it too. If closing it fails the error
   * propagates, so the checklist is not left saying access was revoked when a
   * live link remains; doing the task again retries.
   */
  static async completeTask(
    taskId: string,
    companyId: string,
    status: HrTaskStatus,
  ): Promise<OffboardingTask> {
    const task = await hrRepo.updateOffboardingTask(taskId, companyId, status);
    if (task.kind === 'revoke_access' && status === 'done') {
      await CalendarFeedService.revoke(companyId, task.profile_id);
    }
    return task;
  }
}

export class ScreeningService {
  static create(
    profileId: string,
    companyId: string,
    kind: ScreeningKind,
    providerRef: string | null,
    result: string | null,
    status: ScreeningStatus,
  ): Promise<Screening> {
    return hrRepo.createScreening(
      profileId,
      companyId,
      kind,
      providerRef,
      result,
      status,
    );
  }
  static list(profileId: string, companyId: string): Promise<Screening[]> {
    return hrRepo.getScreenings(profileId, companyId);
  }
}

export class ProfileService {
  static get(
    profileId: string,
    companyId: string,
  ): Promise<EnrichedProfile | null> {
    return hrRepo.getEnrichedProfile(profileId, companyId);
  }
  static updateExtension(
    profileId: string,
    companyId: string,
    patch: Partial<
      Pick<
        ProfileExtension,
        | 'emergency_contact'
        | 'certifications'
        | 'employment_history'
        | 'start_date'
        | 'end_date'
      >
    >,
  ): Promise<ProfileExtension> {
    return hrRepo.upsertProfileExtension(profileId, companyId, patch);
  }
}

export class ViolationService {
  static list(
    companyId: string,
    filter: ViolationFilter,
  ): Promise<Violation[]> {
    return hrRepo.listViolations(companyId, filter);
  }
}
