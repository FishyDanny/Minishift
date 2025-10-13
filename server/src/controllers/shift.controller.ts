import { Request, Response } from 'express';
import { ShiftService } from '../services/shift.service';

/**
 * Get shifts for the authenticated employee.
 * Use employee ID from the request user object set by authentication middleware.
 */

export async function getMyShifts(req: Request, res: Response) {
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

export async function getDepartmentShifts(req: Request, res: Response) {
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

export async function getShiftsByEmployeeName(req: Request, res: Response) {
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
      searchName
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
