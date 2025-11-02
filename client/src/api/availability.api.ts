import axios from 'axios';
import { AvailabilityEntry, RepeatOptions } from '@shared/types';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';

type NewAvailability = Omit<AvailabilityEntry, 'id' | 'employee_id'>;

export const createAvailability = async (
  availability: NewAvailability,
): Promise<AvailabilityEntry> => {
  const user = getUser();
  if (!user) throw new Error('User not found');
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

export const getAvailabilitiesForMonth = async (
  month: number,
  year: number,
  company_id: string,
) => {
  const response = await axios.get(`${BACKEND_URL}/availabilities/month`, {
    params: { month, year, company_id },
  });
  return response.data.data; // This is the object keyed by employee_id
};
