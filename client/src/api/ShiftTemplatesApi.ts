import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import { Role } from '@shared/types';

import { enumStatus } from '../utils/createTemplate';

export const postRoster = async (
  id: number,
  rosterName: string,
  shifts: number[],
) => {
  const user = getUser();

  const tempRoster = {
    id: 0,
    name: rosterName,
    shifts,
  };

  return await axios.post(`${BACKEND_URL}/templates/make-roster`, tempRoster, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const postTemplate = async (
  company_id: string,
  name: string,
  status: string,
  roster: number[],
  created_by: string,
) => {
  const user = getUser();

  await axios.post(
    `${BACKEND_URL}/templates/make-template`,
    {
      company_id,
      name,
      status,
      roster,
      created_by,
    },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const patchRoster = async (id: string, templateId: string) => {
  const user = getUser();

  await axios.patch(
    `${BACKEND_URL}/templates/patch-roster`,
    { id, templateId },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const postShift = async (
  shiftStart: string,
  shiftEnd: string,
  role: string,
) => {
  const user = getUser();

  const tempShifts = {
    time_start: shiftStart,
    time_end: shiftEnd,
    role: role,
  };

  return await axios.post(`${BACKEND_URL}/templates/make-shift`, tempShifts, {
    headers: { 'x-employee-id': user?.id },
  });
};

export const patchShift = async (id: string, rosterId: number) => {
  const user = getUser();

  await axios.patch(
    `${BACKEND_URL}/templates/patch-shift`,
    { id, rosterId },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const publishDraft = async (id: string) => {
  const user = getUser();

  await axios.patch(
    `${BACKEND_URL}/templates/publish-draft`,
    { id: id, role: enumStatus.Published },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const getTemplate = async (id: string) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/templates/get-template`, {
    params: { id: id },
    headers: { 'x-employee-id': user?.id },
  });
};

export const getRoster = async (id: number | string) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/templates/get-roster`, {
    params: { id },
    headers: { 'x-employee-id': user?.id },
  });
};

export const getShift = async (id: number) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/templates/get-shift`, {
    params: { id },
    headers: { 'x-employee-id': user?.id },
  });
};

export const getTemplateFromStatus = async (
  companyId: string | null | undefined,
  status: string,
  created_by: string | undefined,
) => {
  const user = getUser();

  return await axios.get(`${BACKEND_URL}/templates/get-from-status`, {
    params: {
      companyId,
      status,
      created_by,
    },
    headers: { 'x-employee-id': user?.id },
  });
};

export const archivePublishedTemplate = async (id: string, role: string) => {
  const user = getUser();

  axios.patch(
    `${BACKEND_URL}/templates/archive`,
    { id, role },
    { headers: { 'x-employee-id': user?.id } },
  );
};

export const deleteShifts = async (id: string, rosterId: string) => {
  const user = getUser();

  await axios.delete(`${BACKEND_URL}/templates/delete-shifts`, {
    params: { id, rosterId },
    headers: { 'x-employee-id': user?.id },
  });
};

export const deleteRoster = async (id: string, templateId: string) => {
  const user = getUser();

  await axios.delete(`${BACKEND_URL}/templates/delete-roster`, {
    params: { id, templateId },
    headers: { 'x-employee-id': user?.id },
  });
};

export const deleteTemplate = async (id: string) => {
  const user = getUser();

  await axios.delete(`${BACKEND_URL}/templates/delete-template`, {
    params: { id },
    headers: { 'x-employee-id': user?.id },
  });
};
