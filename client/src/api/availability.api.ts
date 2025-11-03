import axios from 'axios';
import { AvailabilityEntry } from '@shared/types';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';

export type NewAvailability = Omit<
  AvailabilityEntry,
  'id' | 'employee_id' | 'parent_id' | 'company_id'
>;

export const createAvailability = async (
  availability: NewAvailability,
): Promise<AvailabilityEntry> => {
  const user = getUser();
  if (!user) throw new Error('User not found');
  console.log(availability);
  try {
    const res = await axios.post(
      `${BACKEND_URL}/availabilities`,
      availability,
      {
        headers: { 'x-employee-id': user.id },
      },
    );

    return res.data.data as AvailabilityEntry;
  } catch (err: any) {
    const message =
      err?.response?.data?.error ||
      err?.response?.data?.detail ||
      'Failed to create availability';
    throw new Error(message);
  }
};

export const getAvailabilities = async (month: number, year: number) => {
  const response = await axios.get(`${BACKEND_URL}/availabilities/`, {
    params: { month, year },
  });
  return response.data.data;
};

export const deleteAvailability = async (id: string) => {
  const user = getUser();
  if (!user) throw new Error('User not found');

  try {
    const response = await axios.delete(`${BACKEND_URL}/availabilities/`, {
      headers: { 'x-employee-id': user.id },
      data: { id },
    });

    return response.data.data;
  } catch (err: any) {
    const message =
      err?.response?.data?.error ||
      err?.response?.data?.detail ||
      'Failed to delete availability';
    throw new Error(message);
  }
};

export const updateAvailability = async (
  availability: NewAvailability & { id: string },
): Promise<AvailabilityEntry> => {
  const user = getUser();
  if (!user) throw new Error('User not found');

  try {
    const res = await axios.patch(
      `${BACKEND_URL}/availabilities/${availability.id}`,
      availability,
      {
        headers: { 'x-employee-id': user.id },
      },
    );

    return res.data.data as AvailabilityEntry;
  } catch (err: any) {
    const message =
      err?.response?.data?.error ||
      err?.response?.data?.detail ||
      'Failed to update availability';
    throw new Error(message);
  }
};
