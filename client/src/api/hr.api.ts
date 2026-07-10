import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  Policy,
  OnboardingProgress,
  OffboardingTask,
  Screening,
  EnrichedProfile,
  Violation,
  CreatePolicyRequest,
  CreateScreeningRequest,
  UploadDocumentRequest,
  UpdateTaskRequest,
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

// --- Policies ---------------------------------------------------------------
export const listPolicies = (): Promise<Policy[]> =>
  unwrap(axios.get(`${base}/policies`, { headers: authHeaders() }));

export const pendingPolicies = (): Promise<Policy[]> =>
  unwrap(axios.get(`${base}/policies/pending`, { headers: authHeaders() }));

export const createPolicy = (body: CreatePolicyRequest): Promise<Policy> =>
  unwrap(axios.post(`${base}/policies`, body, { headers: authHeaders() }));

export const publishPolicy = (id: string): Promise<Policy> =>
  unwrap(
    axios.post(
      `${base}/policies/${id}/publish`,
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

export const uploadDocument = (
  profileId: string,
  type: DocumentType,
  storagePath: string,
): Promise<unknown> => {
  const body: UploadDocumentRequest = { type, storage_path: storagePath };
  return unwrap(
    axios.post(`${base}/profiles/${profileId}/documents`, body, {
      headers: authHeaders(),
    }),
  );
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
