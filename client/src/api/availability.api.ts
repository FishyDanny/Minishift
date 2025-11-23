import axios from 'axios';
import { AvailabilityEntry } from '@shared/types';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import { validateAvailabilityDates } from 'src/utils/availabilityUtils';

export type NewAvailability = Omit<
  AvailabilityEntry,
  'id' | 'employee_id' | 'company_id'
>;

export const createAvailability = async (
  availability: NewAvailability,
): Promise<AvailabilityEntry> => {
  const user = getUser();
  if (!user) throw new Error('User not found');
  validateAvailabilityDates(availability);

  try {
    const res = await axios.post(
      `${BACKEND_URL}/availabilities`,
      availability,
      {
        headers: { 'x-employee-id': user.id },
      },
    );

    return res.data.data as AvailabilityEntry;
  } catch (err: unknown) {
    let message = 'Failed to create availability';

    if (axios.isAxiosError(err)) {
      message =
        err.response?.data?.error || err.response?.data?.detail || message;
    } else if (err instanceof Error) {
      message = err.message;
    }

    throw new Error(message);
  }
};

export const getAvailabilities = async (month: number, year: number) => {
  const response = await axios.get(`${BACKEND_URL}/availabilities/`, {
    params: { month, year },
  });
  return response.data.data;
};

export const deleteAvailability = async (id: string, deleteAll: boolean) => {
  const user = getUser();
  if (!user) throw new Error('User not found');

  try {
    const response = await axios.delete(`${BACKEND_URL}/availabilities/${id}`, {
      headers: { 'x-employee-id': user.id },
      params: { deleteAll },
    });
    return response;
  } catch (err: unknown) {
    let message = 'Failed to delete availability';
    if (axios.isAxiosError(err)) {
      message =
        err.response?.data?.error || err.response?.data?.detail || message;
    } else if (err instanceof Error) {
      message = err.message;
    }
    throw new Error(message);
  }
};

export const updateAvailability = async (
  availability: NewAvailability & { id: string },
): Promise<AvailabilityEntry> => {
  const user = getUser();
  console.log(availability);
  if (!user) throw new Error('User not found');
  validateAvailabilityDates(availability);
  try {
    const res = await axios.patch(
      `${BACKEND_URL}/availabilities/${availability.id}`,
      availability,
      {
        headers: { 'x-employee-id': user.id },
      },
    );

    return res.data.data as AvailabilityEntry;
  } catch (err: unknown) {
    let message = 'Failed to update availability';
    if (axios.isAxiosError(err)) {
      message =
        err.response?.data?.error || err.response?.data?.detail || message;
    } else if (err instanceof Error) {
      message = err.message;
    }
    throw new Error(message);
  }
};
