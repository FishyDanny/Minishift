import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  BlocklistEntry,
  ConsentRosterRow,
  MonitorDashboard,
  ActivityEvent,
  MonitorRetentionSettings,
  CreateBlocklistRequest,
  UpdateBlocklistRequest,
  UpdateRetentionRequest,
  MonitorSeverity,
} from '@shared/types/monitor.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

const unwrap = async <T>(
  p: Promise<{ data: { success: boolean; data: T } }>,
): Promise<T> => {
  const { data } = await p;
  return data.data;
};

const base = `${BACKEND_URL}/monitor`;

// --- Manager / dashboard ----------------------------------------------------
export const getDashboard = (profileId: string): Promise<MonitorDashboard> =>
  unwrap(
    axios.get(`${base}/dashboard`, {
      params: { profileId },
      headers: authHeaders(),
    }),
  );

export const getActivity = (
  profileId: string,
  shiftId?: number,
): Promise<ActivityEvent[]> =>
  unwrap(
    axios.get(`${base}/activity/${profileId}`, {
      params: { shift_id: shiftId },
      headers: authHeaders(),
    }),
  );

export interface ConsentRosterResponse {
  roster: ConsentRosterRow[];
  retention: MonitorRetentionSettings;
}
export const getConsentRoster = (): Promise<ConsentRosterResponse> =>
  unwrap(axios.get(`${base}/consent-roster`, { headers: authHeaders() }));

export const updateRetention = (
  patch: UpdateRetentionRequest,
): Promise<MonitorRetentionSettings> =>
  unwrap(axios.patch(`${base}/retention`, patch, { headers: authHeaders() }));

// --- Blocklist --------------------------------------------------------------
export const listBlocklist = (): Promise<BlocklistEntry[]> =>
  unwrap(axios.get(`${base}/blocklist`, { headers: authHeaders() }));

export const createBlocklist = (
  body: CreateBlocklistRequest,
): Promise<BlocklistEntry> =>
  unwrap(axios.post(`${base}/blocklist`, body, { headers: authHeaders() }));

export const updateBlocklist = (
  id: string,
  body: UpdateBlocklistRequest,
): Promise<BlocklistEntry> =>
  unwrap(
    axios.patch(`${base}/blocklist/${id}`, body, { headers: authHeaders() }),
  );

export const deleteBlocklist = (id: string): Promise<unknown> =>
  unwrap(axios.delete(`${base}/blocklist/${id}`, { headers: authHeaders() }));

// --- Employee self (transparency + erasure) ---------------------------------
export interface SelfMonitorData {
  activity: ActivityEvent[];
  flagged: { id: string; ts: string; severity: MonitorSeverity }[];
  screenshots: { id: string; ts: string; retention_until: string }[];
  consent: { consented_at: string; revoked_at: string | null } | null;
  retention: MonitorRetentionSettings;
}
export const getSelf = (): Promise<SelfMonitorData> =>
  unwrap(axios.get(`${base}/self`, { headers: authHeaders() }));

export const revokeSelfConsent = (): Promise<unknown> =>
  unwrap(axios.post(`${base}/consent/revoke`, {}, { headers: authHeaders() }));

export const deleteSelfData = (): Promise<unknown> =>
  unwrap(axios.post(`${base}/delete`, {}, { headers: authHeaders() }));

export const exportSelfUrl = (): string => `${base}/export`; // open with auth header via axios below
export const exportSelf = async (): Promise<unknown> =>
  unwrap(axios.get(`${base}/export`, { headers: authHeaders() }));
