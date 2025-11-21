import e, { Request, Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { ShiftService } from '../services/shift.service';
import { ComplianceService } from '../services/compliance.service';
import { Shift } from '../../../shared/types/shift.types';
import { Role } from '../../../shared/types';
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
    res.status(200).json({ success: true, data: shifts });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createShift(req: AuthRequest, res: Response) {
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

    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours > 12) {
      return res.status(400).json({
        error: 'Shifts cannot exceed 12 hours',
      });
    }

    const shifts = await ShiftService.createShift(
      start_time as Date,
      end_time as Date,
      role as Role,
      rosterId as number,
      creatorId as string,
      companyId as string,
    );
    res.status(201).json({ success: true, data: shifts });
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

    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours > 10) {
      return res.status(400).json({
        error: 'Shifts cannot exceed 10 hours',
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
export async function getUnassignedShiftsForMonth(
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

export async function bulkAssignShifts(req: AuthRequest, res: Response) {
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

export async function postShift(req: AuthRequest, res: Response) {
  const data = req.body;

  try {
    if (!data.shiftId) {
      return res.status(400).json({
        success: false,
        error:
          'Missing required fields: shiftId, userId, and companyId are required',
      });
    }
    const result = await ShiftService.postShift(data.shiftId);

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
  try {
    const { postedShiftId, offeredShiftId, notes } = req.body;
    const postedShift: Shift = await ShiftService.getShiftById(postedShiftId);
    if (!postedShift) {
      return res
        .status(404)
        .json({ success: false, message: 'Posted shift not found.' });
    }
    const offeredShift: Shift = await ShiftService.getShiftById(offeredShiftId);
    if (!offeredShift) {
      return res
        .status(404)
        .json({ success: false, message: 'Offered shift not found.' });
    }
    // Check compliance for the owner of the posted shift
    // They would lose postedShift and gain offeredShift
    const ownerShifts = await ShiftService.getShiftsByEmployee(
      postedShift.employee_id,
    );
    const ownerShiftsAfterTrade = ownerShifts.filter(
      (shift) => shift.id !== postedShiftId,
    );
    const complianceOwner = ComplianceService.checkShiftCompliance(
      ownerShiftsAfterTrade,
      offeredShift,
    );
    if (!complianceOwner.compliant) {
      return res.status(400).json({
        success: false,
        message: 'Trade offer is non-compliant for owner of posted shift',
        warnings: complianceOwner.warnings,
      });
    }

    const offererShifts = await ShiftService.getShiftsByEmployee(
      offeredShift.employee_id,
    );
    const offererShiftsAfterTrade = offererShifts.filter(
      (shift) => shift.id !== offeredShiftId,
    );
    const complianceOfferer = ComplianceService.checkShiftCompliance(
      offererShiftsAfterTrade,
      postedShift,
    );
    if (!complianceOfferer.compliant) {
      return res.status(400).json({
        success: false,
        message: 'Trade offer is non-compliant with your shifts',
        warnings: complianceOfferer.warnings,
      });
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
    );
    return res.status(200).json({
      success: true,
      message: `Trade offer submitted successfully for posted shift ${postedShiftId}.`,
      data: tradeRequest,
    });
  } catch (error) {
    console.error('Error submitting trade offer:', error);
    res.status(500).json({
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
      return res
        .status(401)
        .json({ error: 'Unauthorized: Company ID not found' });
    }

    const trade_requests =
      await ShiftService.getTradeRequestsByCompany(company_id);

    res.status(200).json({
      success: true,
      data: trade_requests,
      count: trade_requests.length,
    });
  } catch (error) {
    console.error('Error searching trade requests:', error);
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
        error: 'Missing required fields: shiftId and userId are required',
      });
    }

    if (isNaN(shiftId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid shift ID format',
      });
    }

    const result = await ShiftService.cancelPostShift(shiftId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Shift trade post cancelled successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error cancelling shift trade post:', error);

    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to cancel shift trade post',
    });
  }
}

export async function ownerRespondToOffer(req: AuthRequest, res: Response) {
  const { tradeRequestId, action } = req.body;

  try {
    if (!tradeRequestId || !action || !req.user?.id) {
      return res.status(400).json({
        success: false,
        error:
          'Missing required fields: offerId, action, and userId are required',
      });
    }

    if (!['accepted', 'rejected'].includes(action)) {
      return res.status(400).json({
        success: false,
        error: "Invalid action. Must be 'accepted' or 'rejected'",
      });
    }

    const result = await ShiftService.ownerRespondToOffer(
      tradeRequestId,
      req.user.id,
      action,
    );

    res.status(200).json({
      success: true,
      message:
        action === 'accepted'
          ? 'Trade offer accepted successfully. Awaiting manager approval.'
          : 'Trade offer rejected successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error responding to trade offer:', error);

    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to respond to trade offer',
    });
  }
}

export async function managerRespondToTrade(req: AuthRequest, res: Response) {
  const { tradeRequestId, action, reason } = req.body;

  try {
    if (!tradeRequestId || !action || !req.user?.id) {
      return res.status(400).json({
        success: false,
        error:
          'Missing required fields: requestId, action, and managerId are required',
      });
    }

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        error: "Invalid action. Must be 'approve' or 'reject'",
      });
    }

    if (action === 'reject' && !reason) {
      return res.status(400).json({
        success: false,
        error: 'Reason is required for rejections',
      });
    }

    const result = await ShiftService.managerRespondToTrade(
      tradeRequestId,
      req.user.id,
      action,
      reason,
    );

    res.status(200).json({
      success: true,
      message:
        action === 'approve'
          ? 'Trade request approved successfully. Shifts have been swapped.'
          : 'Trade request rejected successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error processing trade request:', error);

    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to process trade request',
    });
  }
}
export async function getMyOutgoingTrades(req: AuthRequest, res: Response) {
  try {
    const employeeId = req.user?.id;
    if (!employeeId) {
      return res.status(401).json({
        success: false,
        error: 'User not authenticated',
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
      error: (error as Error).message || 'Failed to fetch outgoing trades',
    });
  }
}

export async function cancelTradeOffer(req: AuthRequest, res: Response) {
  const { tradeRequestId } = req.body;

  try {
    if (!tradeRequestId || !req.user?.id) {
      return res.status(400).json({
        success: false,
        error:
          'Missing required fields: tradeRequestId and userId are required',
      });
    }

    if (isNaN(tradeRequestId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid trade request ID format',
      });
    }

    const result = await ShiftService.cancelTradeOffer(
      tradeRequestId,
      req.user.id,
    );

    res.status(200).json({
      success: true,
      message: 'Trade offer cancelled successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error cancelling trade offer:', error);

    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to cancel trade offer',
    });
  }
}

export async function updateShift(req: AuthRequest, res: Response) {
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

    // Validate dates if provided
    if (time_start && time_end) {
      const start = new Date(time_start);
      const end = new Date(time_end);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return res.status(400).json({ error: 'Invalid date format' });
      }

      // Check if it's not an overnight shift
      if (end <= start && !(start.getHours() >= 12 && end.getHours() < 12)) {
        return res.status(400).json({
          error:
            'End time must be after start time unless its an overnight shift',
        });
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

// Delete a shift from a roster (used in assign shift page)
export async function deleteShiftFromRoster(req: AuthRequest, res: Response) {
  try {
    const { shiftId, rosterId } = req.query;
    await ShiftService.deleteShiftFromRoster(
      shiftId as string,
      rosterId as string,
    );
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting shift from roster:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to delete shift from roster',
    });
  }
}

export async function cancelShift(req: AuthRequest, res: Response) {
  try {
    const { shiftId } = req.body;

    if (!shiftId) {
      return res.status(400).json({
        success: false,
        error: 'Shift ID is required',
      });
    }

    await ShiftService.cancelShift(parseInt(shiftId));

    res.status(200).json({
      success: true,
      message: 'Shift cancelled successfully',
    });
  } catch (error) {
    console.error('Error cancelling shift:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to cancel shift',
    });
  }
}
