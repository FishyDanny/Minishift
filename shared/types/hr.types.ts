/**
 * HR module (M3) shared contracts. Per project TS rule: no `any` — only
 * interfaces and enums. Mirrors db/migrations/003_hr.sql and docs/HR_MODULE.md.
 * Tenancy is app-enforced (company_id on every row); no RLS.
 */

/** Document kind stored on employee_documents.type. */
export type DocumentType = 'contract' | 'id' | 'cert' | 'other';

/** Onboarding/offboarding task status (DB CHECK constraint). */
export type HrTaskStatus = 'pending' | 'in_progress' | 'done' | 'skipped';

/** Onboarding task kind. */
export type OnboardingTaskKind =
  | 'policy_ack'
  | 'doc_upload'
  | 'profile_complete'
  | 'task';

/** Offboarding task kind. */
export type OffboardingTaskKind =
  | 'exit_interview'
  | 'revoke_access'
  | 'final_pay'
  | 'return_equipment'
  | 'task';

/** Screening kind. */
export type ScreeningKind = 'background' | 'reference' | 'working_rights';

/** Screening status (DB CHECK constraint). */
export type ScreeningStatus = 'pending' | 'in_progress' | 'complete' | 'failed';

/** Source of a violation row in the unified feed. */
export type ViolationSource = 'shift_compliance' | 'monitor';

/** Severity of a violation row. */
export type ViolationSeverity = 'low' | 'medium' | 'high';

/** A versioned company policy. */
export interface Policy {
  id: string;
  company_id: string;
  title: string;
  body: string;
  version: number;
  published_at: string | null;
  superseded_by: string | null;
  created_at: string;
}

/** A policy acknowledgement (UNIQUE policy+profile+version). */
export interface PolicyAcknowledgement {
  id: string;
  policy_id: string;
  profile_id: string;
  company_id: string;
  policy_version: number;
  acknowledged_at: string;
}

/** 1:1 extension of profiles for HR-only fields. */
export interface ProfileExtension {
  profile_id: string;
  company_id: string;
  emergency_contact: Record<string, unknown>;
  certifications: unknown[];
  employment_history: unknown[];
  start_date: string | null;
  end_date: string | null;
  updated_at: string;
}

/** An employee document reference (storage layer TBD — path only). */
export interface EmployeeDocument {
  id: string;
  profile_id: string;
  company_id: string;
  type: DocumentType;
  storage_path: string | null;
  uploaded_at: string;
}

/** An onboarding pipeline task. */
export interface OnboardingTask {
  id: string;
  company_id: string;
  profile_id: string;
  title: string;
  kind: OnboardingTaskKind;
  status: HrTaskStatus;
  due_at: string | null;
  completed_at: string | null;
}

/** An offboarding pipeline task. */
export interface OffboardingTask {
  id: string;
  company_id: string;
  profile_id: string;
  title: string;
  kind: OffboardingTaskKind;
  status: HrTaskStatus;
  completed_at: string | null;
}

/** A screening record (background/reference/working rights). */
export interface Screening {
  id: string;
  profile_id: string;
  company_id: string;
  kind: ScreeningKind;
  status: ScreeningStatus;
  provider_ref: string | null;
  result: string | null;
  completed_at: string | null;
}

/** A row in the unified violation feed (shift compliance + monitor flags). */
export interface Violation {
  id: string;
  company_id: string;
  profile_id: string | null;
  source: ViolationSource;
  severity: ViolationSeverity;
  title: string;
  detail: string;
  ts: string;
}

/** Body for POST /hr/policies. */
export interface CreatePolicyRequest {
  title: string;
  body: string;
}

/** Body for POST /hr/policies/:id/acknowledge. */
export interface AcknowledgePolicyRequest {
  policy_version: number;
}

/** Body for POST /hr/screenings. */
export interface CreateScreeningRequest {
  profile_id: string;
  kind: ScreeningKind;
  provider_ref?: string;
  result?: string;
  status?: ScreeningStatus;
}

/** Body for POST /hr/profiles/:id/documents. */
export interface UploadDocumentRequest {
  type: DocumentType;
  storage_path: string;
}

/** Body for PATCH /hr/onboarding/:taskId and /hr/offboarding/:taskId. */
export interface UpdateTaskRequest {
  status: HrTaskStatus;
}

/** Enriched profile payload for GET /hr/profiles/:id. */
export interface EnrichedProfile {
  profile_id: string;
  company_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  role: string;
  employment_type: string;
  extension: ProfileExtension | null;
  documents: EmployeeDocument[];
  screenings: Screening[];
  onboarding: OnboardingTask[];
  offboarding: OffboardingTask[];
  pending_policy_count: number;
}

/** Onboarding progress payload for GET /hr/onboarding/:profileId. */
export interface OnboardingProgress {
  profile_id: string;
  tasks: OnboardingTask[];
  total: number;
  completed: number;
  /** True when every task is done or skipped. */
  complete: boolean;
}

/** Query filters for GET /hr/violations. */
export interface ViolationFilter {
  source?: ViolationSource;
  severity?: ViolationSeverity;
  profile_id?: string;
}
