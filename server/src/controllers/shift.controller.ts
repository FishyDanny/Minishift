import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { ShiftService } from '../services/shift.service';
import {
  AssignmentComplianceService,
  NonCompliantChangeError,
} from '../services/assignment-compliance.service';
import { getCompanySettings } from '../data-access/settings.repository';
import {
  BulkAssignmentResult,
  BulkAssignResponse,
  NonCompliantResponse,
  Shift,
  ShiftStatus,
} from '../../../shared/types/shift.types';
import { Role } from '../../../shared/types';
import { allInCompany, inCompany } from '../data-access/tenancy.repository';
import { actorOf, requireCompany, respondNotFound } from '../utils/tenant';
import { auditActorOf } from '../utils/audit-actor';

// Handlers that take a shift, roster, employee or trade id check it against
// the caller's company (from the session, never the request) and answer a
// foreign id exactly as a missing one. See utils/tenant.ts.

// Every handler that puts a shift on someone's roster (assign, bulk-assign,
// edit, trade offer, trade approval) runs the same labour-law check, through
// AssignmentComplianceService, and refuses a breach with 400 and the reasons.

/** The 400 for a write the venue's limits do not allow. */
function nonCompliant(
  message: string,
  warnings: string[],
): NonCompliantResponse {
  return {
    success: false,
    error: [message, ...warnings].join(' '),
    message,
    warnings,
  };
}

/** One line naming each refused bulk item and why, for the `error` field. */
function describeRefusal(
  refused: ReadonlyArray<BulkAssignmentResult>,
  total: number,
): string {
  const items = refused.map(
    (r) =>
      `Shift ${r.shift_id} for employee ${r.employee_id}: ${r.warnings.join(' ')}`,
  );
  return [
    `Nothing was assigned: ${refused.length} of ${total} assignments would break the venue's limits.`,
    ...items,
  ].join(' ');
}

/**
 * A roster id from the client, or null for "no roster". The roster page sends
 * -1 for a shift not yet on a roster; stored as-is, that broke the rosters
 * foreign key and failed every "New shift" with a 500.
 */
function rosterIdOrNull(value: unknown): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Both arguments are absolute instants, so an end at or before the start is
// simply invalid -- an overnight shift ends on the following date and is still
// later. This used to carry an exemption for "start in the afternoon, end in
// the morning" read off Date#getHours, which is the *server's* clock: in the
// UTC container that shipped, an end-before-start shift was waved through as
// overnight and stored inverted. The client now rolls the end date forward,
// which is where that case belongs.
function validateShiftTimes(start: Date, end: Date) {
  if (end <= start) {
    return 'End time must be after start time';
  }
  return null;
}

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

export async function getShiftsByEmployee(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const employee_id = req.params.employee_id;

  try {
    if (!(await inCompany('profiles', employee_id, companyId))) {
      return respondNotFound(res, 'Employee not found');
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

export async function getShiftById(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const shift_id = Number(req.params.shift_id);

  try {
    if (!(await inCompany('shifts', req.params.shift_id, companyId))) {
      return respondNotFound(res, 'Shift not found');
    }
    const shifts = await ShiftService.getShiftById(shift_id);
    res.status(200).json({ success: true, data: shifts });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { start_time, end_time, role } = req.body;
  const rosterId = rosterIdOrNull(req.body.rosterId);

  try {
    const start = new Date(start_time);
    const end = new Date(end_time);

    // Validation: start must be before end
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    const validationError = validateShiftTimes(start, end);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    // The daily cap is set in Settings and sold as configurable, so a venue
    // configured for 14 hours has to be able to roster a 14-hour shift.
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    const { maxDailyHours } = await getCompanySettings(companyId);
    if (diffHours > maxDailyHours) {
      return res.status(400).json({
        error: `Shifts cannot exceed ${maxDailyHours} hours`,
      });
    }

    if (
      rosterId !== null &&
      !(await inCompany('rosters', rosterId, companyId))
    ) {
      return respondNotFound(res, 'Roster not found');
    }

    const shifts = await ShiftService.createShift(
      start_time as Date,
      end_time as Date,
      role as Role,
      rosterId,
      actorOf(req),
      companyId,
      auditActorOf(req),
    );
    res.status(201).json({ success: true, data: shifts });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createShiftNoRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { start_time, end_time, role } = req.body;

  try {
    const start = new Date(start_time);
    const end = new Date(end_time);

    // Validation: start must be before end
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    const validationError = validateShiftTimes(start, end);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    // The daily cap is set in Settings and sold as configurable, so a venue
    // configured for 14 hours has to be able to roster a 14-hour shift.
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    const { maxDailyHours } = await getCompanySettings(companyId);
    if (diffHours > maxDailyHours) {
      return res.status(400).json({
        error: `Shifts cannot exceed ${maxDailyHours} hours`,
      });
    }

    const shifts = await ShiftService.createShiftNoRoster(
      start_time as Date,
      end_time as Date,
      role as Role,
      actorOf(req),
      companyId,
      auditActorOf(req),
    );
    res.status(200).json({ success: true, data: shifts });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function patchRosterToShifts(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { shiftId, rosterId } = req.body;
    const [shiftOk, rosterOk] = await Promise.all([
      inCompany('shifts', shiftId, companyId),
      inCompany('rosters', rosterId, companyId),
    ]);
    if (!shiftOk || !rosterOk) return respondNotFound(res);

    const shift = await ShiftService.patchRosterToShifts(
      shiftId as string,
      rosterId as string,
    );
    res.status(200).json({ success: true, data: shift });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function assignShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { shiftId, employeeId } = req.body;

    const [shiftOk, employeeOk] = await Promise.all([
      inCompany('shifts', shiftId, companyId),
      inCompany('profiles', employeeId, companyId),
    ]);
    if (!shiftOk || !employeeOk) return respondNotFound(res);

    const newShift: Shift = await ShiftService.getShiftById(shiftId);

    if (!newShift) return res.status(500).json({ error: 'Shift not found' });

    const settings = await getCompanySettings(newShift.company_id);
    const compliance = await AssignmentComplianceService.check(
      { shift: newShift, employeeId },
      settings,
    );

    if (!compliance.compliant) {
      return res
        .status(400)
        .json(
          nonCompliant('Assign shift is non-compliant.', compliance.warnings),
        );
    }
    const updatedShift = await ShiftService.assignShift(
      newShift,
      employeeId,
      auditActorOf(req),
    );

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
export async function getUnassignedShiftsForMonth(
  req: AuthRequest,
  res: Response,
) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        error: 'Missing required parameters: month, year',
      });
    }

    const shifts = await ShiftService.getUnassignedShiftsForMonth(
      companyId,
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

export async function bulkAssignShifts(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { assignments } = req.body as {
      assignments?: { shift_id: number; employee_id: string }[];
    };

    if (!assignments || !Array.isArray(assignments)) {
      return res.status(400).json({
        error: 'Invalid request: assignments array required',
      });
    }

    // Both sides of every pair: the shift being filled and whoever fills it.
    const [shiftsOk, employeesOk] = await Promise.all([
      allInCompany(
        'shifts',
        assignments.map((a) => a.shift_id),
        companyId,
      ),
      allInCompany(
        'profiles',
        assignments.map((a) => a.employee_id),
        companyId,
      ),
    ]);
    if (!shiftsOk || !employeesOk) return respondNotFound(res);

    // All or nothing: every pair is checked, counting the earlier pairs in
    // this request, and one breach refuses the lot with the result for each.
    const settings = await getCompanySettings(companyId);
    const shifts: Shift[] = await Promise.all(
      assignments.map((a) => ShiftService.getShiftById(a.shift_id)),
    );
    const checks = await AssignmentComplianceService.checkBatch(
      assignments.map((a, i) => ({
        shift: shifts[i],
        employeeId: a.employee_id,
      })),
      settings,
    );
    const results: BulkAssignmentResult[] = assignments.map((a, i) => ({
      shift_id: a.shift_id,
      employee_id: a.employee_id,
      compliant: checks[i].compliant,
      warnings: checks[i].warnings,
    }));

    const refused = results.filter((r) => !r.compliant);
    if (refused.length > 0) {
      const refusal: BulkAssignResponse = {
        success: false,
        error: describeRefusal(refused, results.length),
        message: 'Bulk assignment is non-compliant.',
        results,
      };
      return res.status(400).json(refusal);
    }

    await ShiftService.bulkAssignShifts(assignments, auditActorOf(req));

    const assigned: BulkAssignResponse = {
      success: true,
      message: `Successfully assigned ${assignments.length} shifts`,
      results,
    };
    res.status(200).json(assigned);
  } catch (error) {
    console.error('Error bulk assigning shifts:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function postShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const data = req.body;

  try {
    if (!data.shiftId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: shiftId',
      });
    }
    // Posting a shift offers it up for trade, which only its holder may do.
    if (!(await inCompany('shifts', data.shiftId, companyId))) {
      return respondNotFound(res, 'Shift not found');
    }
    const shift: Shift = await ShiftService.getShiftById(Number(data.shiftId));
    if (!shift || shift.employee_id !== actorOf(req)) {
      return respondNotFound(res, 'Shift not found');
    }
    const result = await ShiftService.postShift(
      data.shiftId,
      auditActorOf(req),
    );

    res.status(201).json({
      success: true,
      message: 'Shift trade posted successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error posting shift trade:', error);

    if ((error as Error).message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: (error as Error).message,
      });
    }

    if ((error as Error).message.includes('already posted')) {
      return res.status(409).json({
        success: false,
        error: (error as Error).message,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal server error while posting shift trade',
    });
  }
}

export async function getPostedShifts(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    if (!employee_id) {
      return res.status(400).json({ error: 'Employee ID is required' });
    }

    const shifts = await ShiftService.getPostedShiftsByEmployee(employee_id);

    res.status(200).json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function getAvailableShifts(req: AuthRequest, res: Response) {
  try {
    const employee_id = req.user?.id;
    const company_id = req.user!.company_id;
    if (!employee_id) {
      return res.status(400).json({ error: 'Employee ID is required' });
    }
    const shifts = await ShiftService.getAvailableShifts(
      employee_id,
      company_id,
    );
    res.status(200).json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createTradeOffer(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { postedShiftId, offeredShiftId, notes } = req.body;

    const postedShift: Shift | null = (await inCompany(
      'shifts',
      postedShiftId,
      companyId,
    ))
      ? await ShiftService.getShiftById(postedShiftId)
      : null;
    if (!postedShift) {
      return res.status(404).json({
        success: false,
        message: 'Posted shift not found.',
      });
    }

    // The shift offered in exchange has to be the caller's own to give.
    const offeredShift: Shift | null = (await inCompany(
      'shifts',
      offeredShiftId,
      companyId,
    ))
      ? await ShiftService.getShiftById(offeredShiftId)
      : null;
    if (!offeredShift || offeredShift.employee_id !== actorOf(req)) {
      return res.status(404).json({
        success: false,
        message: 'Offered shift not found.',
      });
    }

    // The same check a manager's approval runs again before the swap.
    const settings = await getCompanySettings(postedShift.company_id);
    const trade = await AssignmentComplianceService.checkTrade(
      {
        postedShift,
        offeredShift,
        shiftOwnerId: postedShift.employee_id,
        offeringEmployeeId: offeredShift.employee_id,
      },
      settings,
    );

    if (!trade.owner.compliant) {
      return res
        .status(400)
        .json(
          nonCompliant(
            'This trade would put the shift owner out of compliance',
            trade.owner.warnings,
          ),
        );
    }

    if (!trade.offerer.compliant) {
      return res
        .status(400)
        .json(
          nonCompliant(
            'This trade would put you out of compliance',
            trade.offerer.warnings,
          ),
        );
    }

    const now = new Date();
    const postedShiftEnd = new Date(postedShift.time_end);
    const offeredShiftEnd = new Date(offeredShift.time_end);

    const postedShiftDiff = Math.abs(now.getTime() - postedShiftEnd.getTime());
    const offeredShiftDiff = Math.abs(
      now.getTime() - offeredShiftEnd.getTime(),
    );
    const closerShift =
      postedShiftDiff < offeredShiftDiff ? postedShiftEnd : offeredShiftEnd;

    const tradeRequest = await ShiftService.createTradeOffer(
      postedShiftId,
      offeredShiftId,
      postedShift.company_id,
      postedShift.employee_id,
      offeredShift.employee_id,
      notes,
      closerShift,
      auditActorOf(req),
    );

    return res.status(200).json({
      success: true,
      message: `Trade offer submitted for shift ${postedShiftId}`,
      data: tradeRequest,
    });
  } catch (error) {
    console.error('Error submitting trade offer:', error);
    return res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function getTradeRequestsByCompany(
  req: AuthRequest,
  res: Response,
) {
  try {
    const company_id = req.user?.company_id;
    if (!company_id) {
      return res.status(401).json({ error: 'No company ID found' });
    }

    const trade_requests =
      await ShiftService.getTradeRequestsByCompany(company_id);

    res.status(200).json({
      success: true,
      data: trade_requests,
      count: trade_requests.length,
    });
  } catch (error) {
    console.error('Error fetching trade requests:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function cancelPostShift(req: AuthRequest, res: Response) {
  const { shiftId } = req.body;

  try {
    if (!shiftId || !req.user?.id) {
      return res.status(400).json({
        success: false,
        error: 'Missing shift ID or user ID',
      });
    }

    if (isNaN(shiftId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid shift ID',
      });
    }

    const result = await ShiftService.cancelPostShift(
      shiftId,
      req.user.id,
      auditActorOf(req),
    );

    res.status(200).json({
      success: true,
      message: 'Shift post cancelled',
      data: result,
    });
  } catch (error) {
    console.error('Error cancelling shift post:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function ownerRespondToOffer(req: AuthRequest, res: Response) {
  const { tradeRequestId, action } = req.body;

  try {
    if (!tradeRequestId || !action || !req.user?.id) {
      return res.status(400).json({
        success: false,
        error: 'Missing trade request ID, action, or user ID',
      });
    }

    if (action !== 'accepted' && action !== 'rejected') {
      return res.status(400).json({
        success: false,
        error: "Action must be 'accepted' or 'rejected'",
      });
    }

    const result = await ShiftService.ownerRespondToOffer(
      tradeRequestId,
      req.user.id,
      action,
      auditActorOf(req),
    );

    const message =
      action === 'accepted'
        ? 'Trade offer accepted - waiting on manager approval'
        : 'Trade offer rejected';

    res.status(200).json({
      success: true,
      message,
      data: result,
    });
  } catch (error) {
    console.error('Error responding to trade offer:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function managerRespondToTrade(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { tradeRequestId, action, reason } = req.body;

  try {
    if (!tradeRequestId || !action || !req.user?.id) {
      return res.status(400).json({
        success: false,
        error: 'Missing required info',
      });
    }

    if (!(await inCompany('trades', tradeRequestId, companyId))) {
      return respondNotFound(res, 'Trade request not found');
    }

    if (action !== 'approve' && action !== 'reject') {
      return res.status(400).json({
        success: false,
        error: "Action must be 'approve' or 'reject'",
      });
    }

    if (action === 'reject' && !reason) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a reason for rejection',
      });
    }

    const result = await ShiftService.managerRespondToTrade(
      tradeRequestId,
      req.user.id,
      action,
      reason,
      auditActorOf(req),
    );

    const message =
      action === 'approve'
        ? 'Trade approved - shifts have been swapped'
        : 'Trade rejected';

    res.status(200).json({
      success: true,
      message,
      data: result,
    });
  } catch (error) {
    if (error instanceof NonCompliantChangeError) {
      return res.status(400).json(nonCompliant(error.message, error.warnings));
    }
    console.error('Error processing trade request:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function getMyOutgoingTrades(req: AuthRequest, res: Response) {
  try {
    const employeeId = req.user?.id;
    if (!employeeId) {
      return res.status(401).json({
        success: false,
        error: 'Not authenticated',
      });
    }

    const trades = await ShiftService.getMyOutgoingTrades(employeeId);

    res.status(200).json({
      success: true,
      data: trades,
    });
  } catch (error) {
    console.error('Error fetching outgoing trades:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function cancelTradeOffer(req: AuthRequest, res: Response) {
  const { tradeRequestId } = req.body;

  try {
    if (!tradeRequestId || !req.user?.id) {
      return res.status(400).json({
        success: false,
        error: 'Missing trade request ID or user ID',
      });
    }

    if (isNaN(tradeRequestId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid trade request ID',
      });
    }

    const result = await ShiftService.cancelTradeOffer(
      tradeRequestId,
      req.user.id,
      auditActorOf(req),
    );

    res.status(200).json({
      success: true,
      message: 'Trade offer cancelled',
      data: result,
    });
  } catch (error) {
    console.error('Error cancelling trade offer:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
}

export async function updateShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const {
      shiftId,
      time_start,
      time_end,
      location,
      role_tag,
      status,
      employee_id,
    } = req.body;

    if (!shiftId) {
      return res.status(400).json({
        success: false,
        error: 'Shift ID is required',
      });
    }

    const [shiftOk, employeeOk] = await Promise.all([
      inCompany('shifts', shiftId, companyId),
      // Clearing the assignment (null or '') needs no check.
      employee_id ? inCompany('profiles', employee_id, companyId) : true,
    ]);
    if (!shiftOk || !employeeOk) return respondNotFound(res);

    // Judge the shift as it will be after the edit. The calendar sends every
    // field on every save, so "changed" means a different value, not a field
    // that is present; a partial edit keeps the stored value for the rest.
    const current: Shift = await ShiftService.getShiftById(Number(shiftId));
    const start = new Date(time_start || current.time_start);
    const end = new Date(time_end || current.time_end);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    const validationError = validateShiftTimes(start, end);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const settings = await getCompanySettings(companyId);
    const timesChanged =
      start.getTime() !== new Date(current.time_start).getTime() ||
      end.getTime() !== new Date(current.time_end).getTime();

    // The length cap create applies, so an edit cannot make a shift that
    // could not have been created.
    const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (timesChanged && hours > settings.maxDailyHours) {
      return res.status(400).json({
        error: `Shifts cannot exceed ${settings.maxDailyHours} hours`,
      });
    }

    const currentAssignee: string | null = current.employee_id || null;
    const assignee: string | null =
      employee_id !== undefined ? employee_id || null : currentAssignee;
    const resultingStatus: ShiftStatus =
      (status as ShiftStatus | undefined) || current.status;

    // Only a change to when, who or whether it is on can make a breach; an
    // edit to the location of a shift that already breaches is not refused.
    const rosterChanged =
      timesChanged ||
      assignee !== currentAssignee ||
      resultingStatus !== current.status;

    if (assignee && resultingStatus === 'scheduled' && rosterChanged) {
      const compliance = await AssignmentComplianceService.check(
        {
          shift: {
            ...current,
            time_start: start,
            time_end: end,
            employee_id: assignee,
            status: resultingStatus,
          },
          employeeId: assignee,
        },
        settings,
      );
      if (!compliance.compliant) {
        return res
          .status(400)
          .json(
            nonCompliant('Shift edit is non-compliant.', compliance.warnings),
          );
      }
    }

    const updates: {
      time_start?: Date;
      time_end?: Date;
      location?: string;
      role_tag?: string;
      status?: 'scheduled' | 'active' | 'completed' | 'cancelled';
      employee_id?: string | null;
    } = {};

    if (time_start) updates.time_start = new Date(time_start);
    if (time_end) updates.time_end = new Date(time_end);
    if (location) updates.location = location;
    if (role_tag) updates.role_tag = role_tag;
    if (status) updates.status = status;

    // Handle employee assignment - can be null, undefined, or a string
    if (employee_id !== undefined) {
      updates.employee_id = employee_id || null;
    }

    const updatedShift = await ShiftService.updateShift(
      parseInt(shiftId),
      updates,
      auditActorOf(req),
    );

    res.status(200).json({
      success: true,
      message: 'Shift updated successfully',
      data: updatedShift,
    });
  } catch (error) {
    console.error('Error updating shift:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to update shift',
    });
  }
}

/**
 * Delete a shift with automatic cleanup
 * Supports two usage patterns:
 * 1. DELETE with query params (from assign shift page): ?shiftId=123&rosterId=456
 * 2. DELETE with body (from calendar view): { shiftId: 123 }
 * Automatically handles: trade cancellation, roster cleanup, and deletion
 */
export async function deleteShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    // Support both query params (from assign shift page) and body (from calendar)
    const shiftId = req.query.shiftId || req.body?.shiftId;
    const rosterId = req.query.rosterId;

    if (!shiftId) {
      return res.status(400).json({
        success: false,
        error: 'Shift ID is required',
      });
    }

    const [shiftOk, rosterOk] = await Promise.all([
      inCompany('shifts', shiftId as string, companyId),
      rosterId ? inCompany('rosters', rosterId as string, companyId) : true,
    ]);
    if (!shiftOk || !rosterOk) return respondNotFound(res);

    await ShiftService.deleteShift(
      shiftId as string,
      rosterId as string | undefined,
      auditActorOf(req),
    );

    res.status(200).json({
      success: true,
      message: 'Shift deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting shift:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to delete shift',
    });
  }
}
