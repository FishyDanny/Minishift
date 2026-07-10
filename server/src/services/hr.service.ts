import * as hrRepo from '../data-access/hr.repository';
import type {
  Policy,
  PolicyAcknowledgement,
  OnboardingTask,
  OffboardingTask,
  Screening,
  EnrichedProfile,
  OnboardingProgress,
  Violation,
  ViolationFilter,
  DocumentType,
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
export class PolicyService {
  static createDraft(
    companyId: string,
    title: string,
    body: string,
  ): Promise<Policy> {
    return hrRepo.createPolicyDraft(companyId, title, body);
  }
  static publish(policyId: string, companyId: string): Promise<Policy> {
    return hrRepo.publishPolicyVersion(policyId, companyId);
  }
  static list(companyId: string): Promise<Policy[]> {
    return hrRepo.listPolicies(companyId);
  }
  static pending(companyId: string, profileId: string): Promise<Policy[]> {
    return hrRepo.pendingPolicyAcks(companyId, profileId);
  }
  static acknowledge(
    policyId: string,
    profileId: string,
    companyId: string,
    version: number,
  ): Promise<PolicyAcknowledgement | null> {
    return hrRepo.acknowledgePolicy(policyId, profileId, companyId, version);
  }
}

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
  static completeTask(
    taskId: string,
    companyId: string,
    status: HrTaskStatus,
  ): Promise<OffboardingTask> {
    return hrRepo.updateOffboardingTask(taskId, companyId, status);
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
  static uploadDocument(
    profileId: string,
    companyId: string,
    type: DocumentType,
    storagePath: string,
  ) {
    return hrRepo.uploadDocument(profileId, companyId, type, storagePath);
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
