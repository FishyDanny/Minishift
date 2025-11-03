import { Request, Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { AvailabilityService } from '../services/availability.service';

export async function getAvailabilitiesForMonth(
  req: AuthRequest,
  res: Response,
) {
  try {
    const employee_id = req.user?.id;
    const { month, year, company_id } = req.query;

    if (!employee_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID found' });
    }

    if (!month || !year || !company_id) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const availabilities = await AvailabilityService.getAvailabilitiesForMonth(
      company_id as string,
      parseInt(month as string),
      parseInt(year as string),
    );

    res.status(200).json({
      success: true,
      data: availabilities,
    });
  } catch (error) {
    console.error('Error fetching availabilities:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}
