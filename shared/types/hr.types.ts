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

/**
 * How a policy body is written (#110). Bodies from before Markdown existed are
 * `plain` and render exactly as typed; new ones are `markdown`.
 */
export type PolicyBodyFormat = 'plain' | 'markdown';

/**
 * Where one version of a policy stands.
 *   draft      - not published yet; only admins and managers see it.
 *   current    - the published version in force.
 *   superseded - replaced by a later published version.
 *   withdrawn  - taken out of force without a replacement (#115).
 */
export type PolicyState = 'draft' | 'current' | 'superseded' | 'withdrawn';

/**
 * One version of a company policy. Every version of the same policy shares a
 * `policy_group_id` (its lineage, #115), so a rename does not fork history.
 */
export interface Policy {
  id: string;
  company_id: string;
  policy_group_id: string;
  title: string;
  body: string;
  body_format: PolicyBodyFormat;
  version: number;
  published_at: string | null;
  superseded_by: string | null;
  archived_at: string | null;
  created_at: string;
}

/**
 * One row of the policy library (#112): a policy lineage, without its body.
 * Staff see only lineages with a version in force. Acknowledgement counts are
 * for managers and admins, and count active staff only (#116).
 */
export interface PolicySummary {
  /** The version this row opens: the one in force, else the latest. */
  id: string;
  policy_group_id: string;
  title: string;
  version: number;
  state: PolicyState;
  published_at: string | null;
  /** An unpublished draft waiting in this lineage, for admins. */
  draft_id: string | null;
  draft_version: number | null;
  /** Whether the viewer has acknowledged the version in force. */
  viewer_acknowledged: boolean;
  /** Active staff who have acknowledged the version in force (managers). */
  acknowledged_count: number | null;
  /** Active staff who should acknowledge it (managers). */
  staff_count: number | null;
}

/** GET /hr/policies/:id: one version with its body and where it stands. */
export interface PolicyDetail extends Policy {
  state: PolicyState;
  /** When the viewer acknowledged this exact version, if they have. */
  viewer_acknowledged_at: string | null;
  /** The lineage's version in force, if any (may be this one). */
  current_id: string | null;
  current_version: number | null;
  /** An unpublished draft in this lineage, for admins. */
  draft_id: string | null;
}

/** GET /hr/policies/:id/versions: every version of a lineage, no bodies. */
export interface PolicyVersionSummary {
  id: string;
  version: number;
  title: string;
  state: PolicyState;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  acknowledged_count: number;
}

/** One person against the version in force (#116). */
export interface PolicyAckStatusRow {
  profile_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  role: string;
  /** When they acknowledged the version in force, or null if outstanding. */
  acknowledged_at: string | null;
  /** The newest version of this policy they have acknowledged, if any. */
  last_acknowledged_version: number | null;
  /** Whole days since the version in force was published, if outstanding. */
  days_outstanding: number | null;
}

/** GET /hr/policies/:id/acknowledgements. */
export interface PolicyAckReport {
  policy_id: string;
  title: string;
  version: number;
  published_at: string;
  acknowledged: number;
  outstanding: number;
  rows: PolicyAckStatusRow[];
}

/** One acknowledgement on an employee's record (#116). */
export interface EmployeePolicyAck {
  policy_id: string;
  policy_group_id: string;
  title: string;
  version: number;
  acknowledged_at: string;
  /** The version in force now, or null if the policy was withdrawn. */
  current_version: number | null;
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

/**
 * An uploaded employee document (#86). `storage_path` is a key the server
 * made; clients download through GET /hr/documents/:id, never by path.
 */
export interface EmployeeDocument {
  id: string;
  profile_id: string;
  company_id: string;
  type: DocumentType;
  storage_path: string | null;
  file_name: string | null;
  content_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
  uploaded_at: string;
}

/** File types an employee document may be (checked by the server). */
export const DOCUMENT_CONTENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
] as const;

export type DocumentContentType = (typeof DOCUMENT_CONTENT_TYPES)[number];

/** Largest document accepted, in bytes (10 MB). */
export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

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

/**
 * Body for POST /hr/policies. With `policy_group_id` the draft is the next
 * version of that policy; without it, a new policy (or, for older clients,
 * the next version of the policy currently carrying this exact title).
 */
export interface CreatePolicyRequest {
  title: string;
  body: string;
  body_format?: PolicyBodyFormat;
  policy_group_id?: string;
}

/** Body for PATCH /hr/policies/:id (drafts only, #115). */
export interface UpdatePolicyDraftRequest {
  title?: string;
  body?: string;
  body_format?: PolicyBodyFormat;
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

/**
 * POST /hr/profiles/:id/documents takes the file itself as the request body
 * (Content-Type set to the file's type), with ?type= and ?name= in the query.
 */
export interface UploadDocumentQuery {
  type: DocumentType;
  name: string;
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
