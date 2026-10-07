import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  CreateRosterShiftRequest,
  RangeSolveResult,
  RosterWeek,
} from '@shared/types/roster-week.types';
import type {
  StaffName,
  WhyUnfilledResult,
} from '@shared/types/scheduler.types';
import type {
  PublishReceipt,
  PublishReceiptSummary,
} from '@shared/types/receipt.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** GET /roster-week?from=YYYY-MM-DD&days=N — every shift in the range. */
export const getRosterRange = async (
  from: string,
  days: number,
): Promise<RosterWeek> => {
  const { data } = await axios.get<{ success: boolean; data: RosterWeek }>(
    `${BACKEND_URL}/roster-week`,
    { params: { from, days }, headers: authHeaders() },
  );
  return data.data;
};

/** POST /roster-week/shifts — an open shift in the roster for its date. */
export const createRosterShift = async (
  body: CreateRosterShiftRequest,
): Promise<{ id: number; rosterId: number }> => {
  const { data } = await axios.post<{
    success: boolean;
    data: { id: number; rosterId: number };
  }>(`${BACKEND_URL}/roster-week/shifts`, body, { headers: authHeaders() });
  return data.data;
};

/** GET /roster-week/why-unfilled — each open shift in the range, explained. */
export const getWhyUnfilled = async (
  from: string,
  days: number,
): Promise<WhyUnfilledResult> => {
  const { data } = await axios.get<{
    success: boolean;
    data: WhyUnfilledResult;
  }>(`${BACKEND_URL}/roster-week/why-unfilled`, {
    params: { from, days },
    headers: authHeaders(),
  });
  return data.data;
};

/** GET /roster-week/staff — names for labelling solver output. */
export const getStaffNames = async (): Promise<StaffName[]> => {
  const { data } = await axios.get<{ success: boolean; data: StaffName[] }>(
    `${BACKEND_URL}/roster-week/staff`,
    { headers: authHeaders() },
  );
  return data.data;
};

/** GET /roster-week/receipts — receipts for weeks starting in [from, to]. */
export const listPublishReceipts = async (
  from: string,
  to: string,
): Promise<PublishReceiptSummary[]> => {
  const { data } = await axios.get<{
    success: boolean;
    data: PublishReceiptSummary[];
  }>(`${BACKEND_URL}/roster-week/receipts`, {
    params: { from, to },
    headers: authHeaders(),
  });
  return data.data;
};

/**
 * The CSV export of receipts for weeks starting in [from, to]. A plain link,
 * so the browser downloads it with the session cookie, like the policy
 * acknowledgements export.
 */
export const receiptsCsvUrl = (from: string, to: string): string =>
  `${BACKEND_URL}/roster-week/receipts/export?${new URLSearchParams({ from, to }).toString()}`;

/** GET /roster-week/receipts/:id — one receipt in full. */
export const getPublishReceipt = async (
  id: number,
): Promise<PublishReceipt> => {
  const { data } = await axios.get<{ success: boolean; data: PublishReceipt }>(
    `${BACKEND_URL}/roster-week/receipts/${id}`,
    { headers: authHeaders() },
  );
  return data.data;
};

/**
 * POST /roster-week/solve: fill the open shifts in a week, one calendar month
 * at a time when it spans two (#125). Assignments are saved by the server.
 */
export const solveWeek = async (
  from: string,
  days = 7,
): Promise<RangeSolveResult> => {
  const { data } = await axios.post<{
    success: boolean;
    data: RangeSolveResult;
  }>(
    `${BACKEND_URL}/roster-week/solve`,
    { from, days },
    { headers: authHeaders() },
  );
  return data.data;
};
