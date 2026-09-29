import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { requireCompany } from '../utils/tenant';
import axios from 'axios';
import { ShiftService } from '../services/shift.service';
import { AvailabilityService } from '../services/availability.service';
import { getCompanySettings } from '../data-access/settings.repository';
import { utcOffsetHoursFor } from '../utils/timezone';

const SCHEDULER_URL = process.env.SCHEDULER_URL || 'http://localhost:3081';

export async function autogenerateSchedule(req: AuthRequest, res: Response) {
  // The run reads the company's staff and availability and writes assignments
  // back, so it is always the caller's own company. A company_id in the body
  // is ignored.
  const company_id = requireCompany(req, res);
  if (!company_id) return;
  try {
    const { month, year } = req.body;

    if (!month || !year) {
      return res.status(400).json({
        error: 'Missing required fields: month, year',
      });
    }

    const settings = await getCompanySettings(company_id);

    // The venue's offset, not the server's. Reading it from the Node process
    // meant the same roster was scheduled differently depending on where the
    // backend happened to run — a container in UTC would place an Australian
    // venue's days ten hours out.
    const utcOffsetHours = utcOffsetHoursFor(settings.timezone);
    // The shift queries use the opposite (JS getTimezoneOffset) convention,
    // where east of Greenwich is negative.
    const timezone = -utcOffsetHours;

    // Fetch unassigned shifts for the month
    const shifts = await ShiftService.getUnassignedShiftsForMonth(
      company_id,
      month,
      year,
      timezone,
    );

    if (!shifts || shifts.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No unassigned shifts found for the specified month',
        data: {
          status: 'no_shifts',
          scheduled_shifts: [],
          unassigned_shifts: [],
          statistics: {
            // Unnecessary info atm
            total_shifts_requested: 0,
            total_shifts_scheduled: 0,
            unassigned_shifts: 0,
          },
        },
      });
    }

    // Fetch availabilities for all employees
    const availabilities = await AvailabilityService.getAvailabilitiesForMonth(
      company_id,
      month,
      year,
    );

    if (!availabilities || Object.keys(availabilities).length === 0) {
      return res.status(400).json({
        error: 'No employee availabilities found for the company',
      });
    }

    // Fetch employee roles
    const employeeRoles =
      await AvailabilityService.getEmployeeRoles(company_id);

    if (!employeeRoles || Object.keys(employeeRoles).length === 0) {
      return res.status(400).json({
        error: 'No employees found for the company',
      });
    }

    // Fetch existing assigned shifts for rest period validation
    const existingShifts = await ShiftService.getExistingShiftsForScheduling(
      company_id,
      month,
      year,
      timezone,
    );

    // Call the Python scheduler with all required data
    const response = await axios.post(
      `${SCHEDULER_URL}/api/scheduler/generate-schedule`,
      {
        company_id,
        month,
        year,
        shifts,
        availabilities,
        employee_roles: employeeRoles,
        existing_shifts: existingShifts,
        // The solver's field name. Sending `timezone` silently fell through to
        // the service's hardcoded default of 11 hours.
        timezone_offset_hours: utcOffsetHours,
        // The company's own thresholds, so what Settings shows is what the
        // solver actually enforces.
        max_daily_hours: settings.maxDailyHours,
        max_monthly_hours: settings.maxMonthlyHours,
        min_rest_hours: settings.minRestHours,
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

    if (axios.isAxiosError(error) && error.response) {
      return res.status(error.response.status || 500).json({
        error: 'Scheduler service error',
        details: error.response.data,
      });
    }

    return res.status(500).json({
      error: (error as Error).message,
    });
  }
}
