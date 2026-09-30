import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  Policy,
  PolicyAckReport,
  PolicyDetail,
  PolicySummary,
  PolicyVersionSummary,
  EmployeePolicyAck,
  UpdatePolicyDraftRequest,
  OnboardingProgress,
  OffboardingTask,
  Screening,
  EnrichedProfile,
  Violation,
  CreatePolicyRequest,
  CreateScreeningRequest,
  EmployeeDocument,
  HrTaskStatus,
  DocumentType,
  ProfileExtension,
} from '@shared/types/hr.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** The authed user's own profile id (for self-service endpoints). */
export const selfId = (): string | undefined => getUser()?.id;

/** Unwrap the `{ success, data }` envelope used by HR endpoints. */
const unwrap = async <T>(
  p: Promise<{ data: { success: boolean; data: T } }>,
): Promise<T> => {
  const { data } = await p;
  return data.data;
};

const base = `${BACKEND_URL}/hr`;

// --- Policies (#110, #112, #113, #115, #116) --------------------------------
/** The policy library: one row per policy, no bodies. */
export const listPolicies = (): Promise<PolicySummary[]> =>
  unwrap(axios.get(`${base}/policies`, { headers: authHeaders() }));

export const pendingPolicies = (): Promise<Policy[]> =>
  unwrap(axios.get(`${base}/policies/pending`, { headers: authHeaders() }));

export const getPolicy = (id: string): Promise<PolicyDetail> =>
  unwrap(axios.get(`${base}/policies/${id}`, { headers: authHeaders() }));

export const listPolicyVersions = (
  id: string,
): Promise<PolicyVersionSummary[]> =>
  unwrap(
    axios.get(`${base}/policies/${id}/versions`, { headers: authHeaders() }),
  );

export const createPolicy = (body: CreatePolicyRequest): Promise<Policy> =>
  unwrap(axios.post(`${base}/policies`, body, { headers: authHeaders() }));

export const updatePolicyDraft = (
  id: string,
  body: UpdatePolicyDraftRequest,
): Promise<Policy> =>
  unwrap(
    axios.patch(`${base}/policies/${id}`, body, { headers: authHeaders() }),
  );

export const deletePolicyDraft = async (id: string): Promise<void> => {
  await axios.delete(`${base}/policies/${id}`, { headers: authHeaders() });
};

export const publishPolicy = (id: string): Promise<Policy> =>
  unwrap(
    axios.post(
      `${base}/policies/${id}/publish`,
      {},
      { headers: authHeaders() },
    ),
  );

export const withdrawPolicy = (id: string): Promise<Policy> =>
  unwrap(
    axios.post(
      `${base}/policies/${id}/withdraw`,
      {},
      { headers: authHeaders() },
    ),
  );

export const acknowledgePolicy = (
  id: string,
  policyVersion: number,
): Promise<unknown> =>
  unwrap(
    axios.post(
      `${base}/policies/${id}/acknowledge`,
      { policy_version: policyVersion },
      { headers: authHeaders() },
    ),
  );

export const getPolicyAcknowledgements = (
  id: string,
): Promise<PolicyAckReport> =>
  unwrap(
    axios.get(`${base}/policies/${id}/acknowledgements`, {
      headers: authHeaders(),
    }),
  );

/** The CSV export: a plain link, so the browser downloads it with the cookie. */
export const policyAcknowledgementsCsvUrl = (id: string): string =>
  `${base}/policies/${id}/acknowledgements?format=csv`;

export const getEmployeePolicyAcks = (
  profileId: string,
): Promise<EmployeePolicyAck[]> =>
  unwrap(
    axios.get(`${base}/policies/by-employee/${profileId}`, {
      headers: authHeaders(),
    }),
  );

// --- Onboarding ------------------------------------------------------------
export const getOnboarding = (profileId: string): Promise<OnboardingProgress> =>
  unwrap(
    axios.get(`${base}/onboarding/${profileId}`, { headers: authHeaders() }),
  );

export const completeOnboardingTask = (
  taskId: string,
  status: HrTaskStatus,
): Promise<unknown> =>
  unwrap(
    axios.patch(
      `${base}/onboarding/${taskId}`,
      { status },
      { headers: authHeaders() },
    ),
  );

// --- Offboarding -----------------------------------------------------------
export const createOffboarding = (
  profileId: string,
): Promise<OffboardingTask[]> =>
  unwrap(
    axios.post(
      `${base}/offboarding/${profileId}`,
      {},
      { headers: authHeaders() },
    ),
  );

export const completeOffboardingTask = (
  taskId: string,
  status: HrTaskStatus,
): Promise<unknown> =>
  unwrap(
    axios.patch(
      `${base}/offboarding/${taskId}`,
      { status },
      { headers: authHeaders() },
    ),
  );

// --- Screenings ------------------------------------------------------------
export const createScreening = (
  body: CreateScreeningRequest,
): Promise<Screening> =>
  unwrap(axios.post(`${base}/screenings`, body, { headers: authHeaders() }));

export const getScreenings = (profileId: string): Promise<Screening[]> =>
  unwrap(
    axios.get(`${base}/screenings/${profileId}`, { headers: authHeaders() }),
  );

// --- Profiles + documents --------------------------------------------------
export const getProfile = (profileId: string): Promise<EnrichedProfile> =>
  unwrap(
    axios.get(`${base}/profiles/${profileId}`, { headers: authHeaders() }),
  );

export const updateProfileExtension = (
  profileId: string,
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
): Promise<ProfileExtension> =>
  unwrap(
    axios.patch(`${base}/profiles/${profileId}/extension`, patch, {
      headers: authHeaders(),
    }),
  );

/** Upload a document file for a person (#86). The body is the file itself. */
export const uploadDocument = (
  profileId: string,
  type: DocumentType,
  file: File,
): Promise<EmployeeDocument> =>
  unwrap(
    axios.post(`${base}/profiles/${profileId}/documents`, file, {
      params: { type, name: file.name },
      headers: {
        ...authHeaders(),
        'Content-Type': file.type || 'application/octet-stream',
      },
    }),
  );

/** A plain link: the browser downloads it with the session cookie. */
export const documentDownloadUrl = (documentId: string): string =>
  `${base}/documents/${documentId}`;

export const deleteDocument = async (documentId: string): Promise<void> => {
  await axios.delete(`${base}/documents/${documentId}`, {
    headers: authHeaders(),
  });
};

// --- Violations ------------------------------------------------------------
export const listViolations = (filter?: {
  source?: string;
  severity?: string;
  profile_id?: string;
}): Promise<Violation[]> =>
  unwrap(
    axios.get(`${base}/violations`, { params: filter, headers: authHeaders() }),
  );
