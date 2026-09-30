import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { AvailabilityService } from '../services/availability.service';
import { AvailabilityEntry, RepeatOptions } from '../../../shared/types';
import { inCompany } from '../data-access/tenancy.repository';
import { requireCompany, respondNotFound } from '../utils/tenant';

export async function getAvailabilitiesForMonth(
  req: AuthRequest,
  res: Response,
) {
  // The caller's own company; a company_id in the query is ignored.
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const availabilities = await AvailabilityService.getAvailabilitiesForMonth(
      companyId,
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

export async function getAvailabilities(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    const company_id = req.user?.company_id;
    const { month, year } = req.query;

    if (!employee_id || !company_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID or company ID found' });
    }

    if (!month || !year) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const availabilities = await AvailabilityService.getAvailabilities(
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

export async function createAvailability(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    const company_id = req.user?.company_id;

    if (!employee_id || !company_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID found' });
    }
    const { start, end, full_day, repeat, repeat_end, parent_id } = req.body;

    // Check if the required fields are present
    if (!start || !end || !repeat) {
      return res
        .status(400)
        .json({ error: 'Missing required fields: start, end, or repeat' });
    }

    // Validate the repeat option
    if (!Object.values(RepeatOptions).includes(repeat)) {
      return res.status(400).json({ error: 'Invalid repeat option' });
    }

    // Validate date formats
    const startDate = new Date(start);
    const endDate = new Date(end);
    const repeatEndDate = repeat_end ? new Date(repeat_end) : undefined;

    const isValidDate = (date: Date) => !isNaN(date.getTime());

    // Check if the start and end dates are valid
    if (!isValidDate(startDate)) {
      return res.status(400).json({ error: 'Invalid start date format' });
    }
    if (!isValidDate(endDate)) {
      return res.status(400).json({ error: 'Invalid end date format' });
    }

    // Check if repeat_end is a valid date
    if (repeatEndDate && !isValidDate(repeatEndDate)) {
      return res.status(400).json({ error: 'Invalid repeat end date format' });
    }

    // Check if start is before end
    if (startDate >= endDate) {
      return res
        .status(400)
        .json({ error: 'Start date must be before end date' });
    }

    // Check if repeat_end is after start date
    if (repeatEndDate && repeatEndDate <= startDate) {
      return res
        .status(400)
        .json({ error: 'Repeat end date must be after start date' });
    }

    const maxYear = 9999;
    const minYear = 1000;
    const startYear = startDate.getFullYear();
    const endYear = endDate.getFullYear();

    if (
      startYear < minYear ||
      startYear > maxYear ||
      endYear < minYear ||
      endYear > maxYear
    ) {
      return res.status(400).json({
        error:
          'Invalid year in date. Please provide a valid date within the reasonable year range.',
      });
    }

    const availability: AvailabilityEntry = {
      id: '',
      start,
      end,
      full_day,
      repeat,
      repeat_end: repeat_end || undefined,
      employee_id,
      parent_id: parent_id || undefined,
      company_id,
    };

    const createdAvailability =
      await AvailabilityService.createAvailability(availability);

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

export async function deleteAvailability(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    const company_id = req.user?.company_id;

    if (!employee_id || !company_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID found' });
    }

    const { id } = req.params;
    const { deleteAll } = req.query;

    if (!id) {
      return res.status(400).json({ error: 'Missing availability id' });
    }

    if (!(await inCompany('availabilities', id, company_id))) {
      return respondNotFound(res, 'Availability not found');
    }

    const deletedAvailability = await AvailabilityService.deleteAvailability(
      id,
      deleteAll === 'true',
    );

    res.status(200).json({
      success: true,
      data: deletedAvailability,
    });
  } catch (error) {
    console.error('Error deleting availability:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function updateAvailability(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    const company_id = req.user?.company_id;

    if (!employee_id || !company_id) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: No employee ID or company ID found' });
    }

    const { id } = req.params;
    const { start, end, full_day, repeat, repeat_end, parent_id } = req.body;

    if (!id || !start || !end || !repeat) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (!Object.values(RepeatOptions).includes(repeat)) {
      return res.status(400).json({ error: 'Invalid repeat option' });
    }

    // The service loads and rebuilds the whole series by id, so both ids are
    // checked, not just the row the final UPDATE filters by company.
    const [itemOk, parentOk] = await Promise.all([
      inCompany('availabilities', id, company_id),
      parent_id ? inCompany('availabilities', parent_id, company_id) : true,
    ]);
    if (!itemOk || !parentOk) {
      return respondNotFound(res, 'Availability not found');
    }

    const availability: AvailabilityEntry = {
      id,
      employee_id,
      company_id,
      start,
      end,
      full_day,
      repeat,
      repeat_end: repeat_end || undefined,
      parent_id: parent_id || undefined,
    };

    const updatedAvailability =
      await AvailabilityService.updateAvailability(availability);

    res.status(200).json({
      success: true,
      data: updatedAvailability,
    });
  } catch (error) {
    console.error('Error updating availability:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}
