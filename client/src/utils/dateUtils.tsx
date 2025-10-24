import { Shift } from '../../../shared/types/shift.types';

export const frontendShift = (shiftData: any): Shift => ({
  ...shiftData,
  time_start: new Date(shiftData.time_start),
  time_end: new Date(shiftData.time_end),
  created_at: new Date(shiftData.created_at),
});
