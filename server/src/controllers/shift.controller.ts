import { Request, Response } from "express";
import { ShiftService } from "../services/shift.service";

/**
 * Get shifts for the authenticated employee.
 * Use employee ID from the request user object set by authentication middleware.
 */

export async function getMyShifts(req: Request, res: Response) {
  try {
    const employee_id = req.user?.id;
    if (!employee_id) {
      return res.status(400).json({ error: "Employee ID is required" });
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
    res.status(200).json({success: true, data: shifts, count: shifts.length});
  } catch (error) {
    res.status(500).json({success: false, error: (error as Error).message});
  }
}

export async function createShift(req: Request, res: Response) {
  const { start_time, end_time, role, rosterId } = req.body;

  try {
    const start = new Date(start_time);
    const end = new Date(end_time);

    // 🧠 Validation: start must be before end
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    if (end <= start) {
      return res.status(400).json({ error: "End time must be after start time" });
    }
    
    const shifts = await ShiftService.createShift(start_time as Date, end_time as Date, role as Enumerator, rosterId as number);
    res.status(200).json({success: true, data: shifts});
  } catch (error) {
    res.status(500).json({success: false, error: (error as Error).message});
  }
}
