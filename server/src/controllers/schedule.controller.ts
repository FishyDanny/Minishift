import { Request, Response } from 'express';
import axios from 'axios';
import { ShiftService } from '../services/shift.service';

const SCHEDULER_URL = process.env.SCHEDULER_URL || 'http://localhost:3081';

export async function autogenerateSchedule(req: Request, res: Response) {
  try {
    const { company_id, month, year, shifts, availabilities } = req.body;

    if (!company_id || !month || !year || !shifts || !availabilities) {
      return res.status(400).json({
        error:
          'Missing required fields: company_id, month, year, shifts, availabilities',
      });
    }

    // Fetch existing assigned shifts from the end of previous month and start of next month
    // to check rest period constraints across month boundaries
    const existingShifts = await ShiftService.getExistingShiftsForScheduling(
      company_id,
      month,
      year,
    );

    // Call the Python scheduler with existing shifts
    const response = await axios.post(
      `${SCHEDULER_URL}/api/scheduler/generate-schedule`,
      {
        company_id,
        month,
        year,
        shifts,
        availabilities,
        existing_shifts: existingShifts,
      },
    );

    if (response.data.success) {
      const schedulerResult = response.data.data;
      const scheduledShifts = schedulerResult.scheduled_shifts || [];

      if (scheduledShifts.length > 0) {
        const assignments = scheduledShifts.map(
          (shift: { shift_id: number; employee_id: string }) => ({
            shift_id: shift.shift_id,
            employee_id: shift.employee_id,
          }),
        );

        try {
          await ShiftService.bulkAssignShifts(assignments);
        } catch (assignError: unknown) {
          console.error(
            'Error applying shift assignments:',
            (assignError as Error).message,
          );
          return res.status(500).json({
            error: 'Schedule generated but failed to apply assignments',
            details: (assignError as Error).message,
          });
        }
      }

      return res.status(200).json(response.data);
    } else {
      return res.status(400).json({
        error: 'Scheduler failed to generate schedule',
        details: response.data,
      });
    }
  } catch (error: unknown) {
    console.error('Error auto-generating schedule:', (error as Error).message);
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
}
