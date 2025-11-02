import { Response } from 'express';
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
/**
 * POST create a new availability
 */
export async function createAvailability(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    if (!employee_id) {
      return res.status(400).json({ error: 'Employee ID is required' });
    }

    const availability = {
      ...req.body,
      employee_id,
    };

    const createdAvailability =
      await AvailabilityService.createAvailability(availability);

    res.status(201).json({
      success: true,
      data: createdAvailability,
    });
  } catch (error) {
    console.error('Error creating availability:', error);
    res.status(400).json({
      success: false,
      error: (error as Error).message,
    });
  }
}
