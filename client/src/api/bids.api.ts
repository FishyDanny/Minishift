import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  AvailableShift,
  BulkBidResult,
  MyBidShift,
} from '@shared/types/bid.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** Unwrap the `{ success, data }` envelope used by the bids list endpoints. */
const unwrap = async <T>(
  p: Promise<{ data: { success: boolean; data: T } }>,
): Promise<T> => {
  const { data } = await p;
  return data.data;
};

const base = `${BACKEND_URL}/bids`;

// --- Open shifts (employee) -------------------------------------------------
/** Shifts open for bidding in the authed employee's company, with bid counts. */
export const listAvailableShifts = (): Promise<AvailableShift[]> =>
  unwrap(
    axios.get(`${base}/available`, { headers: authHeaders() }),
  );

// --- My bids (employee) -----------------------------------------------------
/** Shifts the authed employee has bid on, with derived status (pending/accepted/lost). */
export const listMyBids = (): Promise<MyBidShift[]> =>
  unwrap(axios.get(`${base}/mine`, { headers: authHeaders() }));

// --- Bidders for a shift (manager) -----------------------------------------
/** Bidder profile ids for a shift. The backend returns ids only; resolve
 *  names separately via the auth profile endpoint. */
export const listBiddersForShift = (shiftId: number): Promise<string[]> =>
  unwrap(
    axios.get(`${base}/shift/${shiftId}/bidders`, { headers: authHeaders() }),
  );

// --- Place / withdraw bids --------------------------------------------------
/** Place a single bid on a shift. Resolves on success; throws on failure. */
export const placeBid = (shiftId: number): Promise<void> =>
  axios
    .post(`${base}`, { shiftId }, { headers: authHeaders() })
    .then(() => undefined);

/** Withdraw the authed employee's bid on a shift. Resolves on success. */
export const withdrawBid = (shiftId: number): Promise<void> =>
  axios
    .delete(`${base}/${shiftId}`, { headers: authHeaders() })
    .then(() => undefined);

// --- Bulk bid ---------------------------------------------------------------
export interface BulkBidSummary {
  total: number;
  successful: number;
  failed: number;
  results: BulkBidResult[];
}

/** Place bids on multiple shifts at once. The bulk endpoint returns a flat
 *  `{ success, summary, results }` shape (not the `{ success, data }`
 *  envelope), so it is mapped here rather than unwrapped. */
export const placeBulkBids = (shiftIds: number[]): Promise<BulkBidSummary> =>
  axios
    .post(`${base}/bulk`, { shiftIds }, { headers: authHeaders() })
    .then((res) => {
      const body = res.data as {
        summary: { total: number; successful: number; failed: number };
        results: BulkBidResult[];
      };
      return {
        total: body.summary.total,
        successful: body.summary.successful,
        failed: body.summary.failed,
        results: body.results,
      };
    });