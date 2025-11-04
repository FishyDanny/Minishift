import { Request, Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { ShiftService } from '../services/shift.service';
import { ComplianceService } from '../services/compliance.service';
import { Shift } from '../models/shift.model';

/**
 * Get shifts for the authenticated employee.
 * Use employee ID from the request user object set by authentication middleware.
 */

export async function getMyShifts(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    if (!employee_id) {
      return res.status(400).json({ error: 'Employee ID is required' });
    }
    const shifts = await ShiftService.getShiftsByEmployee(employee_id);
    res.status(200).json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function getShiftsByEmployee(req: Request, res: Response) {
  const employee_id = req.params.employee_id;

  try {
    const shifts = await ShiftService.getShiftsByEmployee(employee_id);

    res.status(200).json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function getShiftById(req: Request, res: Response) {
  const shift_id = Number(req.params.shift_id);

  try {
    const shifts = await ShiftService.getShiftById(shift_id);
    res.status(200).json({ success: true, data: shifts, count: shifts.length });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createShift(req: Request, res: Response) {
  const { start_time, end_time, role, rosterId, creatorId, companyId } =
    req.body;

  try {
    const start = new Date(start_time);
    const end = new Date(end_time);

    // 🧠 Validation: start must be before end
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }
    // If the start is greater than the end AND it's not an overnight shift sack.
    if (end <= start && !(start.getHours() >= 12 && end.getHours() < 12)) {
      return res.status(400).json({
        error:
          'End time must be after start time unless its an overnight shift',
      });
    }

    const shifts = await ShiftService.createShift(
      start_time as Date,
      end_time as Date,
      role as Enumerator,
      rosterId as number,
      creatorId as string,
      companyId as string,
    );
    res.status(200).json({ success: true, data: shifts });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createShiftNoRoster(req: Request, res: Response) {
  const { start_time, end_time, role, creatorId, companyId } = req.body;

  try {
    const start = new Date(start_time);
    const end = new Date(end_time);

    // 🧠 Validation: start must be before end
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }
    // If the start is greater than the end AND it's not an overnight shift sack.
    if (end <= start && !(start.getHours() >= 12 && end.getHours() < 12)) {
      return res.status(400).json({
        error:
          'End time must be after start time unless its an overnight shift',
      });
    }

    const shifts = await ShiftService.createShiftNoRoster(
      start_time as Date,
      end_time as Date,
      role as Enumerator,
      creatorId as string,
      companyId as string,
    );
    res.status(200).json({ success: true, data: shifts });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function patchRosterToShifts(req: Request, res: Response) {
  try {
    const { shiftId, rosterId } = req.body;

    const shift = await ShiftService.patchRosterToShifts(shiftId as string, rosterId as string);
    res.status(200).json({success: true, data: shift});
  } catch (error) {
    res.status(500).json({success: false, error: (error as Error).message});
  }
}

export async function assignShift(req: Request, res: Response) {
  try {
    const { shiftId, employeeId } = req.body;

    const newShift: Shift = await ShiftService.getShiftById(shiftId);

    if (!newShift) return res.status(500).json({ error: 'Shift not found' });

    const existingShifts: Shift[] =
      await ShiftService.getShiftsByEmployee(employeeId);
    const compliance = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
    );

    if (!compliance.compliant) {
      return res.status(400).json({
        success: false,
        message: 'Assign shift is non-compliant.',
        warnings: compliance.warnings,
      });
    }
    const updatedShift = await ShiftService.assignShift(newShift, employeeId);

    res.status(200).json({
      success: true,
      message: `Shift with id: ${shiftId} successfully assigned to employee with id: ${employeeId}.`,
      data: updatedShift,
    });
  } catch (error) {
    console.error('Error with assigning shift:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function getDepartmentShifts(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;

    if (!employee_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID found' });
    }

    const shifts = await ShiftService.getShiftsByDepartment(employee_id);

    res.status(200).json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error) {
    console.error('Error fetching department shifts:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function getShiftsByEmployeeName(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    const searchName = req.query.name as string;

    if (!employee_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID found' });
    }

    if (!searchName) {
      return res.status(400).json({ error: 'Search name is required' });
    }

    const shifts = await ShiftService.getShiftsByEmployeeFirstName(
      employee_id,
      searchName,
    );

    res.status(200).json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error) {
    console.error('Error searching shifts:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

/**
 * Get all unassigned shifts for a specific month and company
 */
export async function getUnassignedShiftsForMonth(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    const { month, year, company_id } = req.query;

    if (!employee_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID found' });
    }

    if (!month || !year || !company_id) {
      return res.status(400).json({
        error: 'Missing required parameters: month, year, company_id',
      });
    }

    const shifts = await ShiftService.getUnassignedShiftsForMonth(
      company_id as string,
      parseInt(month as string),
      parseInt(year as string),
    );

    res.status(200).json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error) {
    console.error('Error fetching unassigned shifts:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function bulkAssignShifts(req: Request, res: Response) {
  try {
    const { assignments } = req.body;

    if (!assignments || !Array.isArray(assignments)) {
      return res.status(400).json({
        error: 'Invalid request: assignments array required',
      });
    }

    await ShiftService.bulkAssignShifts(assignments);

    res.status(200).json({
      success: true,
      message: `Successfully assigned ${assignments.length} shifts`,
    });
  } catch (error) {
    console.error('Error bulk assigning shifts:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}
