import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type { Timecard } from '@shared/types/timecard.types';

const headers = () => ({ 'x-employee-id': getUser()?.id });
const url = (path: string) => `${BACKEND_URL}/timecards${path}`;

export interface MyTimecards {
  open: Timecard | null;
  recent: Timecard[];
}

type Reply<T> = { data: { success: boolean; data: T } };

/** The signed-in person's open card, if any, and their recent cards. */
export const getMyTimecards = async (): Promise<MyTimecards> =>
  (
    await axios.get<Reply<MyTimecards>['data']>(url('/me'), {
      headers: headers(),
    })
  ).data.data;

/** Clock in or out. No time is sent: the server's clock is the only one. */
export const clockIn = async (): Promise<Timecard> =>
  (
    await axios.post<Reply<Timecard>['data']>(
      url('/clock-in'),
      {},
      { headers: headers() },
    )
  ).data.data;

export const clockOut = async (note: string): Promise<Timecard> =>
  (
    await axios.post<Reply<Timecard>['data']>(
      url('/clock-out'),
      { note },
      { headers: headers() },
    )
  ).data.data;

/** Managers and the owner: everyone's cards by status. */
export const listTimecards = async (status: string): Promise<Timecard[]> =>
  (
    await axios.get<Reply<Timecard[]>['data']>(url(''), {
      params: { status },
      headers: headers(),
    })
  ).data.data;

export const decideTimecard = async (
  id: string,
  action: 'approve' | 'reject',
  reason: string,
): Promise<Timecard> =>
  (
    await axios.post<Reply<Timecard>['data']>(
      url(`/${id}/${action}`),
      { reason },
      { headers: headers() },
    )
  ).data.data;

/** The payroll CSV for a range: a plain link, a preview that locks nothing. */
export const payrollCsvUrl = (from: string, to: string): string =>
  url(`/export?${new URLSearchParams({ from, to }).toString()}`);
