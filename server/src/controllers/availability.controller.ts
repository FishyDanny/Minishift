import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { AvailabilityService } from '../services/availability.service';
import { AvailabilityEntry, RepeatOptions } from '../../../shared/types';

export async function getAvailabilitiesForMonth(
  req: AuthRequest,
  res: Response,
) {
  try {
    const employee_id = req.user?.id;
    const { month, year, company_id } = req.query;
    console.log('📩 Incoming request q:', req.query);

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
    // console.log('📩 avail', availabilities);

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

export async function createAvailability(req: AuthRequest, res: Response) {
  try {
    // console.log('📩 Incoming request body:', req.body);

    const employee_id = req.user?.id;
    const company_id = req.user?.company_id;

    if (!employee_id || !company_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID found' });
    }
    const { start, end, full_day, repeat, repeat_end, parent_id } = req.body;

    if (!start || !end || !repeat) {
      return res
        .status(400)
        .json({ error: 'Missing required fields: start, end, or repeat' });
    }

    if (!Object.values(RepeatOptions).includes(repeat)) {
      return res.status(400).json({ error: 'Invalid repeat option' });
    }

    const availability: AvailabilityEntry = {
      id: '',
      start,
      end,
      full_day,
      repeat,
      repeatEnd: repeat_end || undefined,
      employee_id,
      parent_id: parent_id || undefined,
      company_id,
    };

    // console.log(
    //   '🧱 Controller → Availability object before sending to service:',
    //   availability,
    // );
    const createdAvailability =
      await AvailabilityService.createAvailability(availability);
    // console.log('✅ Controller → Created availability:', createdAvailability);

    res.status(200).json({
      success: true,
      data: createdAvailability,
    });
  } catch (error) {
    console.error('Error creating availability:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}
