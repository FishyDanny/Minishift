import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import ShiftTrading from 'src/pages/ShiftTrading/ShiftTrading';
import userEvent from '@testing-library/user-event';

export const getRoster = async (
  date: string,
  companyId: string | null | undefined,
) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/rosters/my-roster`, {
    params: { date, companyId },
    headers: { 'x-employee-id': user?.id },
  });
};

export const getShiftFromId = async (id: string | number) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/shifts/shift-id/${id}`, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const getProfileFromId = async (id: string | number) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/auth/profile/${id}`, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const postRoster = async (
  date: string,
  rosterName: string,
  shifts: string[],
  assigned: null,
  companyId: string | null | undefined,
  createdBy: string | undefined,
) => {
  const user = getUser();

  const newRoster = {
    date,
    rosterName,
    shifts,
    assigned,
    companyId,
    createdBy,
  };

  return await axios.post(`${BACKEND_URL}/rosters/my-roster`, newRoster, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const postShift = async (
  start_time: string | Date,
  end_time: string | Date,
  role: string,
  rosterId: number | string,
  creatorId: string | undefined,
  companyId: string | null | undefined,
) => {
  const user = getUser();

  const newShift = {
    start_time,
    end_time,
    role,
    rosterId,
    creatorId,
    companyId,
  };

  return await axios.post(`${BACKEND_URL}/shifts/create`, newShift, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const patchRoster = async (
  shiftId: string,
  rosterId: string | number,
) => {
  const user = getUser();

  await axios.patch(
    `${BACKEND_URL}/rosters/my-roster`,
    { shiftId, rosterId },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const patchRosterToShifts = async (
  shiftId: string,
  rosterId: string,
) => {
  const user = getUser();

  axios.patch(
    `${BACKEND_URL}/shifts/patchRosterToShifts`,
    { shiftId, rosterId },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const shiftAssign = async (shiftId: string, employeeId: string) => {
  const user = getUser();

  await axios.patch(
    `${BACKEND_URL}/shifts/assignShift`,
    { shiftId, employeeId },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const deleteRoster = async (id: number) => {
  const user = getUser();

  await axios.delete(`${BACKEND_URL}/rosters/my-roster`, {
    params: { id },
    headers: { 'x-employee-id': user?.id },
  });
};

export const deleteShift = async (
  id: number | null,
  rosterId: number | null,
) => {
  const user = getUser();

  await axios.delete(`${BACKEND_URL}/shifts/delete-shift`, {
    params: { shiftId: id, rosterId },
    headers: { 'x-employee-id': user?.id },
  });
};

export const postShiftNoRoster = async (
  start_time: string | Date,
  end_time: string | Date,
  role: string,
  creatorId: string | undefined,
  companyId: string | null | undefined,
) => {
  const user = getUser();

  const newShift = {
    start_time,
    end_time,
    role,
    creatorId,
    companyId,
  };

  return axios.post(`${BACKEND_URL}/shifts/createShiftNoRoster`, newShift, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const getBidFromId = async (shiftId: number) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/bids/shift/${shiftId}/bidders`, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const getAssignableUsers = async (
  role: string,
  companyId: string | null | undefined,
  startTime: string,
  endTime: string,
) => {
  const user = getUser();

  return axios.get(`${BACKEND_URL}/auth/getAssignableUsers`, {
    params: {
      role,
      companyId,
      startTime,
      endTime,
    },
    headers: { 'x-employee-id': user?.id },
  });
};

export const getUnassignedShifts = async (
  month: number,
  year: number,
  company_id: string | null | undefined,
) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/shifts/unassigned`, {
    params: {
      month,
      year,
      company_id,
    },
    headers: { 'x-employee-id': user?.id },
  });
};

export const getMonthAvaliability = async (
  month: number,
  year: number,
  company_id: string | null | undefined,
) => {
  const user = getUser();

  return axios.get(`${BACKEND_URL}/availabilities/month`, {
    params: {
      month,
      year,
      company_id,
    },
    headers: { 'x-employee-id': user?.id },
  });
};

export const callAutoscheduler = async (
  company_id: string | null | undefined,
  month: number,
  year: number,
  shifts: number[],
  availabilities: number[],
) => {
  const user = getUser();

  return await axios.post(
    `${BACKEND_URL}/scheduler/generate-schedule`,
    {
      company_id,
      month,
      year,
      shifts,
      availabilities,
    },
    { headers: { 'x-employee-id': user?.id } },
  );
};
