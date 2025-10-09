import { Request, Response } from "express";
import { ShiftService } from "../services/shift.service";

export async function getShiftsByEmployee(req: Request, res: Response) {
    const employee_id = req.params.employee_id;
    try {
        const shifts = await ShiftService.getShiftsByEmployee(employee_id);
        res.status(200).json({ shifts });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
}