import axios from 'axios';
import { BACKEND_URL } from '../config';
import { Shift } from '@shared/types/shift.types';

export const convertDates = (
  shift:
    | Shift
    | (Omit<Shift, 'time_start' | 'time_end' | 'created_at'> & {
        time_start: string | Date;
        time_end: string | Date;
        created_at?: string | Date;
      }),
): Shift => ({
  ...shift,
  time_start: new Date(shift.time_start),
  time_end: new Date(shift.time_end),
  created_at: shift.created_at ? new Date(shift.created_at) : new Date(),
});

export const fetchShifts = async (employeeId: string) => {
  const res = await axios.get(`${BACKEND_URL}/shifts/my-shifts`, {
    headers: {
      'x-employee-id': employeeId,
    },
  });
  return Array.isArray(res.data.data) ? res.data.data : [];
};

export const fetchMyPostedShifts = async (employeeId: string) => {
  const res = await axios.get(`${BACKEND_URL}/shifts/my-posted-shifts`, {
    headers: {
      'x-employee-id': employeeId,
    },
  });
  return Array.isArray(res.data.data) ? res.data.data : [];
};

export const fetchMyOutgoingTrades = async (employeeId: string) => {
  const res = await axios.get(`${BACKEND_URL}/shifts/my-outgoing-trades`, {
    headers: {
      'x-employee-id': employeeId,
    },
  });
  return Array.isArray(res.data.data) ? res.data.data : [];
};

export const fetchAvailableShifts = async (employeeId: string) => {
  const res = await axios.get(`${BACKEND_URL}/shifts/available-shifts`, {
    headers: {
      'x-employee-id': employeeId,
    },
  });
  return Array.isArray(res.data.data) ? res.data.data : [];
};

export const fetchTradeRequests = async (employeeId: string) => {
  const res = await axios.get(`${BACKEND_URL}/shifts/trade-requests`, {
    headers: {
      'x-employee-id': employeeId,
    },
  });
  return Array.isArray(res.data.data) ? res.data.data : [];
};

export const postShift = async (employeeId: string, shiftId: string) => {
  await axios.post(
    `${BACKEND_URL}/shifts/post-shift`,
    {
      shiftId,
    },
    {
      headers: {
        'x-employee-id': employeeId,
      },
    },
  );
};

export const cancelPost = async (employeeId: string, shiftId: string) => {
  await axios.delete(`${BACKEND_URL}/shifts/cancel-post`, {
    data: {
      shiftId,
    },
    headers: {
      'x-employee-id': employeeId,
    },
  });
};

export const cancelTradeRequest = async (
  employeeId: string,
  tradeRequestId: string,
) => {
  await axios.delete(`${BACKEND_URL}/shifts/cancel-trade-offer`, {
    data: {
      tradeRequestId,
    },
    headers: {
      'x-employee-id': employeeId,
    },
  });
};

export const offerTrade = async (
  employeeId: string,
  postedShiftId: string,
  offeredShiftId: string,
  notes: string,
) => {
  const res = await axios.post(
    `${BACKEND_URL}/shifts/offer-trade`,
    {
      postedShiftId,
      offeredShiftId,
      notes,
    },
    {
      headers: {
        'x-employee-id': employeeId,
      },
    },
  );
  return res.data;
};

export const respondToOffer = async (
  employeeId: string,
  tradeRequestId: string,
  action: 'accepted' | 'rejected',
) => {
  await axios.post(
    `${BACKEND_URL}/shifts/owner-respond-offer`,
    {
      tradeRequestId,
      action,
    },
    {
      headers: {
        'x-employee-id': employeeId,
      },
    },
  );
};

export const managerAction = async (
  employeeId: string,
  tradeRequestId: string,
  action: 'approve' | 'reject',
  reason: string,
) => {
  await axios.post(
    `${BACKEND_URL}/shifts/manager-action`,
    {
      tradeRequestId,
      action,
      reason,
    },
    {
      headers: {
        'x-employee-id': employeeId,
      },
    },
  );
};

export const formatDate = (date: Date | string) => {
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return String(date);
  }
};

export const formatTime = (date: Date | string) => {
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return String(date);
  }
};
