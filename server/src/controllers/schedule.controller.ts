import { Request, Response } from 'express';
import axios from 'axios';
import { ShiftService } from '../services/shift.service';

const SCHEDULER_URL = process.env.SCHEDULER_URL || 'http://localhost:3081';

export async function autogenerateSchedule(req: Request, res: Response) {
  try {
    const { company_id, month, year, shifts, availabilities } = req.body;

    // Validate required fields
    if (!company_id || !month || !year || !shifts || !availabilities) {
      return res.status(400).json({
        error:
          'Missing required fields: company_id, month, year, shifts, availabilities',
      });
    }

    // Call the Python scheduler
    const response = await axios.post(
      `${SCHEDULER_URL}/api/scheduler/generate-schedule`,
      {
        company_id,
        month,
        year,
        shifts,
        availabilities,
      },
    );

    if (response.data.success) {
      const schedulerResult = response.data.data;
      const scheduledShifts = schedulerResult.scheduled_shifts || [];
      // Apply the assignments to the database
      if (scheduledShifts.length > 0) {
        const assignments = scheduledShifts.map(
          (shift: { shift_id: number; employee_id: string }) => ({
            shift_id: shift.shift_id,
            employee_id: shift.employee_id,
          }),
        );

        // Call the service directly instead of making an HTTP request
        try {
          await ShiftService.bulkAssignShifts(assignments);
        } catch (assignError: unknown) {
          console.error('Error applying shift assignments:', assignError);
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
  } catch (error) {
    if (error && typeof error === 'object' && 'response' in error) {
      const errResponse = (error as { response: { data: { detail?: string } } })
        .response;
      return res.status(500).json({
        error: errResponse.data?.detail || 'Failed to auto-generate schedule',
      });
    }

    return res.status(500).json({
      error: 'Failed to auto-generate schedule',
    });
  }
}
