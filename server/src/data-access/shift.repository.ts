import { pool } from '../utils/database';
import { Shift } from '../../../shared/types/shift.types';
import { Role } from '../../../shared/types';

export const getShiftById = async (shiftId: number): Promise<Shift> => {
  // Reproduces the PostgREST embed 'employee:profiles!shifts_employee_id_fkey
  // (first_name, last_name)' as a LATERAL json subquery (null when unassigned).
  const { rows } = await pool.query(
    `SELECT s.*,
       (SELECT json_build_object('first_name', p.first_name, 'last_name', p.last_name)
        FROM profiles p WHERE p.id = s.employee_id) AS employee
     FROM shifts s
     WHERE s.id = $1::bigint`,
    [shiftId],
  );

  const data = rows[0];
  if (!data) throw new Error(`Shift with id ${shiftId} not found`);

  if (!data.employee) {
    return {
      id: data.id.toString(),
      employee_id: data.employee_id,
      company_id: data.company_id,
      time_start: new Date(data.time_start),
      time_end: new Date(data.time_end),
      location: data.location,
      role_tag: data.role_tag,
      status: data.status,
      created_at: data.created_at,
      employee: {
        first_name: 'Unassigned',
        last_name: '',
      },
      is_trading: data.is_trading,
    } as Shift;
  }

  return {
    id: data.id.toString(),
    employee_id: data.employee_id,
    company_id: data.company_id,
    time_start: new Date(data.time_start),
    time_end: new Date(data.time_end),
    location: data.location,
    role_tag: data.role_tag,
    status: data.status,
    created_at: data.created_at,
    employee: {
      first_name: data.employee.first_name,
      last_name: data.employee.last_name,
    },
    is_trading: data.is_trading,
  } as Shift;
};

export const createShift = async (
  shiftStart: Date,
  shiftEnd: Date,
  role: Role,
  roster: number | null,
  userId: string | null,
  companyId: string,
  isOvernight: boolean,
) => {
  const { rows } = await pool.query(
    `INSERT INTO shifts
       (time_start, time_end, role_tag, roster_id, created_by, company_id, is_overnight)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [shiftStart, shiftEnd, role, roster, userId, companyId, isOvernight],
  );
  return rows[0];
};

export const createShiftNoRoster = async (
  shiftStart: Date,
  shiftEnd: Date,
  role: Role,
  userId: string | null,
  companyId: string,
  isOvernight: boolean,
) => {
  const { rows } = await pool.query(
    `INSERT INTO shifts
       (time_start, time_end, role_tag, created_by, company_id, is_overnight)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [shiftStart, shiftEnd, role, userId, companyId, isOvernight],
  );
  return rows[0];
};

export const patchRosterToShifts = async (
  shiftId: string,
  rosterId: string,
) => {
  const { rows } = await pool.query(
    `UPDATE shifts SET roster_id = $2::bigint WHERE id = $1::bigint RETURNING *`,
    [shiftId, rosterId],
  );
  return rows[0];
};

export const assignShift = async (newShift: Shift, employeeId: string) => {
  const { rows } = await pool.query(
    `UPDATE shifts SET employee_id = $2 WHERE id = $1::bigint RETURNING *`,
    [newShift.id, employeeId],
  );

  if (rows.length === 0)
    throw new Error(
      `Failed to assign shift ${newShift.id} to employee ${employeeId}`,
    );

  return rows[0];
};

export const getShiftsByEmployee = async (employeeId: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM shifts
     WHERE employee_id = $1 AND status = 'scheduled'
     ORDER BY time_start ASC`,
    [employeeId],
  );
  return rows;
};

export const getScheduledShiftsByEmployee = async (employeeId: string) => {
  const { rows } = await pool.query(
    `SELECT s.*,
       (SELECT json_build_object('first_name', p.first_name, 'last_name', p.last_name)
        FROM profiles p WHERE p.id = s.employee_id) AS employee
     FROM shifts s
     WHERE s.employee_id = $1 AND s.status = 'scheduled'
     ORDER BY s.time_start ASC`,
    [employeeId],
  );
  return rows;
};

export const getUserCompanyId = async (employeeId: string) => {
  const { rows } = await pool.query(
    `SELECT company_id FROM profiles WHERE id = $1`,
    [employeeId],
  );

  if (rows.length === 0) {
    throw new Error('Failed to fetch user company information');
  }

  return rows[0].company_id;
};

export const getShiftsByCompany = async (companyId: string) => {
  const { rows } = await pool.query(
    `SELECT s.*,
       (SELECT json_build_object('first_name', p.first_name, 'last_name', p.last_name)
        FROM profiles p WHERE p.id = s.employee_id) AS employee
     FROM shifts s
     WHERE s.company_id = $1
     ORDER BY s.time_start ASC`,
    [companyId],
  );
  return rows;
};

export const searchEmployeesByFirstName = async (
  companyId: string,
  searchName: string,
) => {
  // Parameterised ILIKE — the original interpolated searchName into the
  // pattern, which let %/_ wildcards through.
  const { rows } = await pool.query(
    `SELECT id FROM profiles
     WHERE company_id = $1 AND first_name ILIKE $2`,
    [companyId, `%${searchName}%`],
  );
  return rows;
};

export const getShiftsByEmployeeIds = async (employeeIds: string[]) => {
  const { rows } = await pool.query(
    `SELECT s.*,
       (SELECT json_build_object('first_name', p.first_name, 'last_name', p.last_name)
        FROM profiles p WHERE p.id = s.employee_id) AS employee
     FROM shifts s
     WHERE s.employee_id = ANY($1::uuid[])
     ORDER BY s.time_start ASC`,
    [employeeIds],
  );
  return rows;
};

export async function getUnassignedShiftsByCompanyAndDateRange(
  company_id: string,
  startISO: string,
  endISO: string,
) {
  const { rows } = await pool.query(
    `SELECT id, time_start, time_end, role_tag
     FROM shifts
     WHERE company_id = $1
       AND employee_id IS NULL
       AND time_start >= $2::timestamptz
       AND time_start <= $3::timestamptz
     ORDER BY time_start ASC`,
    [company_id, startISO, endISO],
  );
  return rows;
}

export const updateShiftEmployee = async (
  shiftId: number,
  employeeId: string,
) => {
  await pool.query(`UPDATE shifts SET employee_id = $2 WHERE id = $1::bigint`, [
    shiftId,
    employeeId,
  ]);
};

/** Who holds each shift now, and in which company, for the audit trail. */
export const getShiftAssignees = async (
  ids: ReadonlyArray<number>,
): Promise<
  Array<{ id: string; employee_id: string | null; company_id: string }>
> => {
  if (ids.length === 0) return [];
  const { rows } = await pool.query(
    `SELECT id, employee_id, company_id FROM shifts WHERE id = ANY($1::bigint[])`,
    [ids],
  );
  return rows;
};

export const getAssignedShiftsByCompany = async (companyId: string) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, employee_id, time_start, time_end
       FROM shifts
       WHERE company_id = $1 AND employee_id IS NOT NULL`,
      [companyId],
    );
    return rows;
  } catch (error) {
    console.error('Error fetching assigned shifts:', error);
    return [];
  }
};

export const updateShiftTradingStatus = async (
  shiftId: string,
  isTrading: boolean,
) => {
  await pool.query(`UPDATE shifts SET is_trading = $2 WHERE id = $1::bigint`, [
    shiftId,
    isTrading,
  ]);
};

export const getShiftWithTradingStatus = async (shiftId: string) => {
  const { rows } = await pool.query(
    `SELECT id, is_trading, company_id FROM shifts WHERE id = $1::bigint`,
    [shiftId],
  );
  if (rows.length === 0) throw new Error('Shift not found');
  return rows[0];
};

export const cancelShiftPost = async (shiftId: string, userId: string) => {
  const { rows } = await pool.query(
    `SELECT is_trading, previous_shift_owner
     FROM shifts
     WHERE id = $1::bigint
       AND (employee_id = $2::uuid OR previous_shift_owner = $2::uuid)`,
    [shiftId, userId],
  );

  if (rows.length === 0) {
    throw new Error('Shift not found or not yours to cancel');
  }

  const shift = rows[0];
  const updates: { is_trading?: boolean; previous_shift_owner?: null } = {};

  if (shift.is_trading) {
    updates.is_trading = false;
  } else if (shift.previous_shift_owner) {
    updates.previous_shift_owner = null;
  }

  if (!Object.keys(updates).length) return shift;

  const { rows: updated } = await pool.query(
    `UPDATE shifts
     SET is_trading = $2, previous_shift_owner = $3
     WHERE id = $1::bigint
     RETURNING *`,
    [shiftId, updates.is_trading ?? null, updates.previous_shift_owner ?? null],
  );
  return updated[0];
};

export const cancelRelatedTrades = async (shiftId: string) => {
  await pool.query(
    `UPDATE trades
     SET owner_review_status = 'rejected', manager_review_status = 'cancelled'
     WHERE (posted_shift_id = $1::bigint OR offered_shift_id = $1::bigint)
       AND manager_review_status NOT IN ('approved', 'rejected')`,
    [shiftId],
  );
};

export const getPostedShiftsByEmployee = async (employeeId: string) => {
  const { rows: currentlyPosted } = await pool.query(
    `SELECT * FROM shifts
     WHERE employee_id = $1 AND status = 'scheduled' AND is_trading = true
     ORDER BY time_start ASC`,
    [employeeId],
  );

  const { rows: previouslyOwned } = await pool.query(
    `SELECT * FROM shifts
     WHERE previous_shift_owner = $1 AND status = 'scheduled'
     ORDER BY time_start ASC`,
    [employeeId],
  );

  const combined = [...currentlyPosted, ...previouslyOwned];
  const unique = new Map(combined.map((s) => [s.id, s]));

  return Array.from(unique.values()).sort(
    (a, b) =>
      new Date(a.time_start).getTime() - new Date(b.time_start).getTime(),
  );
};

export const getAcceptedTradesByShift = async (shiftId: number) => {
  const { rows } = await pool.query(
    `SELECT owner_review_status, manager_review_status
     FROM trades
     WHERE posted_shift_id = $1::bigint AND owner_review_status = 'accepted'`,
    [shiftId],
  );
  return rows;
};

export const getAvailableShiftsForEmployee = async (
  employeeId: string,
  companyId: string,
) => {
  const { rows } = await pool.query(
    `SELECT id FROM shifts
     WHERE employee_id <> $1::uuid
       AND company_id = $2
       AND status = 'scheduled'
       AND is_trading = true
     ORDER BY time_start ASC`,
    [employeeId, companyId],
  );
  return rows;
};

export const checkExistingTradeOffer = async (
  postedShiftId: number,
  offeredShiftId: number,
  offeringEmployeeId: string,
) => {
  const { rows } = await pool.query(
    `SELECT id FROM trades
     WHERE posted_shift_id = $1::bigint
       AND offered_shift_id = $2::bigint
       AND offering_employee_id = $3::uuid
       AND owner_review_status = 'pending'`,
    [postedShiftId, offeredShiftId, offeringEmployeeId],
  );
  // maybeSingle semantics: null when no row, not an error.
  return rows[0] ?? null;
};

export const insertTradeOffer = async (
  postedShiftId: number,
  offeredShiftId: number,
  companyId: string,
  shiftOwnerId: string,
  offeringEmployeeId: string,
  notes: string,
  shiftStartDate: Date,
) => {
  const { rows } = await pool.query(
    `INSERT INTO trades
       (posted_shift_id, offered_shift_id, company_id, shift_owner_id,
        offering_employee_id, notes, reviewed_by, owner_review_status,
        shift_start_date)
     VALUES ($1, $2, $3, $4, $5, $6, NULL, 'pending', $7)
     RETURNING *`,
    [
      postedShiftId,
      offeredShiftId,
      companyId,
      shiftOwnerId,
      offeringEmployeeId,
      notes,
      shiftStartDate,
    ],
  );
  return rows[0];
};

export const getTradeRequestsByCompany = async (companyId: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM trades
     WHERE company_id = $1
       AND owner_review_status = 'accepted'
       AND manager_review_status = 'pending'
     ORDER BY shift_start_date ASC`,
    [companyId],
  );
  return rows;
};

export const getEmployeeProfile = async (employeeId: string) => {
  const { rows } = await pool.query(
    `SELECT first_name, last_name FROM profiles WHERE id = $1`,
    [employeeId],
  );
  return rows[0];
};

export const getPendingTradeOffersByShift = async (shiftId: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM trades
     WHERE posted_shift_id = $1::bigint
       AND owner_review_status IN ('pending', 'accepted')
     ORDER BY shift_start_date ASC`,
    [shiftId],
  );
  return rows;
};

export const getTradeOfferWithShiftOwner = async (tradeOfferId: string) => {
  const { rows } = await pool.query(
    `SELECT t.*,
       (SELECT json_build_object('employee_id', s.employee_id)
        FROM shifts s WHERE s.id = t.posted_shift_id) AS posted_shift
     FROM trades t
     WHERE t.id = $1::uuid`,
    [tradeOfferId],
  );
  if (rows.length === 0) throw new Error('Trade offer not found');
  return rows[0];
};

export const cancelPreviousAcceptedTrades = async (
  postedShiftId: number,
  currentTradeId: string,
) => {
  try {
    await pool.query(
      `UPDATE trades
       SET owner_review_status = 'rejected', manager_review_status = 'cancelled'
       WHERE posted_shift_id = $1::bigint
         AND owner_review_status = 'accepted'
         AND id <> $2::uuid`,
      [postedShiftId, currentTradeId],
    );
  } catch (error) {
    console.error('Failed to cancel previous trades:', error);
  }
};

export const updateTradeOwnerResponse = async (
  tradeOfferId: string,
  action: 'accepted' | 'rejected',
) => {
  const { rows } = await pool.query(
    `UPDATE trades
     SET owner_review_status = $2, manager_review_status = 'pending'
     WHERE id = $1::uuid
     RETURNING *`,
    [tradeOfferId, action],
  );
  return rows[0];
};

export const getTradeRequestById = async (requestId: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM trades WHERE id = $1::uuid`,
    [requestId],
  );
  if (rows.length === 0) throw new Error('Trade request not found');
  return rows[0];
};

export const approveTradeRequest = async (
  requestId: string,
  managerId: string,
) => {
  const { rows: tradeRows } = await pool.query(
    `SELECT * FROM trades WHERE id = $1::uuid`,
    [requestId],
  );
  if (tradeRows.length === 0) throw new Error('Failed to fetch trade');
  const trade = tradeRows[0];

  await pool.query(
    `UPDATE trades
     SET manager_review_status = 'approved', reviewed_by = $2::uuid
     WHERE id = $1::uuid`,
    [requestId, managerId],
  );

  await pool.query(
    `UPDATE shifts
     SET is_trading = false, previous_shift_owner = $2::uuid
     WHERE id = $1::bigint`,
    [trade.posted_shift_id, trade.shift_owner_id],
  );

  await pool.query(
    `UPDATE trades SET owner_review_status = 'rejected'
     WHERE posted_shift_id = $1::bigint AND id <> $2::uuid`,
    [trade.posted_shift_id, requestId],
  );
};

export const swapShiftEmployees = async (
  postedShiftId: number,
  offeredShiftId: number,
  offeringEmployeeId: string,
  shiftOwnerId: string,
) => {
  await pool.query(`UPDATE shifts SET employee_id = $2 WHERE id = $1::bigint`, [
    postedShiftId,
    offeringEmployeeId,
  ]);
  await pool.query(`UPDATE shifts SET employee_id = $2 WHERE id = $1::bigint`, [
    offeredShiftId,
    shiftOwnerId,
  ]);
};

export const rejectTradeRequest = async (
  requestId: string,
  managerId: string,
  reason?: string,
) => {
  const { rows } = await pool.query(
    `UPDATE trades
     SET manager_review_status = 'rejected', reviewed_by = $2::uuid,
         rejection_reason = $3
     WHERE id = $1::uuid
     RETURNING *`,
    [requestId, managerId, reason ?? null],
  );
  return rows[0];
};

export const getOutgoingTradesByEmployee = async (employeeId: string) => {
  // Reproduces the triple PostgREST embed (posted_shift, offered_shift,
  // shift_owner) via row_to_json / json_build_object subqueries.
  const { rows } = await pool.query(
    `SELECT t.*,
       (SELECT row_to_json(ps) FROM shifts ps WHERE ps.id = t.posted_shift_id) AS posted_shift,
       (SELECT row_to_json(os) FROM shifts os WHERE os.id = t.offered_shift_id) AS offered_shift,
       (SELECT json_build_object('first_name', p.first_name, 'last_name', p.last_name)
        FROM profiles p WHERE p.id = t.shift_owner_id) AS shift_owner
     FROM trades t
     WHERE t.offering_employee_id = $1::uuid
     ORDER BY t.shift_start_date ASC`,
    [employeeId],
  );
  return rows;
};

export const cancelTradeOffer = async (
  tradeRequestId: string,
  userId: string,
) => {
  const { rows } = await pool.query(
    `DELETE FROM trades
     WHERE id = $1::uuid AND offering_employee_id = $2::uuid
     RETURNING *`,
    [tradeRequestId, userId],
  );

  if (rows.length === 0) {
    throw new Error('Trade not found or not yours to cancel');
  }
  return rows[0];
};

export const updateShift = async (
  shiftId: number,
  updates: {
    time_start?: Date;
    time_end?: Date;
    location?: string;
    role_tag?: string;
    status?: 'scheduled' | 'active' | 'completed' | 'cancelled';
    employee_id?: string | null;
  },
) => {
  const sets: string[] = [];
  const params: Array<string | number | Date | null> = [];
  let i = 1;

  if (updates.time_start !== undefined) {
    sets.push(`time_start = $${i}::timestamptz`);
    params.push(updates.time_start);
    i++;
  }
  if (updates.time_end !== undefined) {
    sets.push(`time_end = $${i}::timestamptz`);
    params.push(updates.time_end);
    i++;
  }
  if (updates.location !== undefined) {
    sets.push(`location = $${i}`);
    params.push(updates.location);
    i++;
  }
  if (updates.role_tag !== undefined) {
    sets.push(`role_tag = $${i}`);
    params.push(updates.role_tag);
    i++;
  }
  if (updates.status !== undefined) {
    sets.push(`status = $${i}`);
    params.push(updates.status);
    i++;
  }
  if (updates.employee_id !== undefined) {
    sets.push(`employee_id = $${i}::uuid`);
    params.push(updates.employee_id);
    i++;
  }

  params.push(shiftId);

  if (sets.length === 0) {
    const { rows } = await pool.query(
      `SELECT * FROM shifts WHERE id = $1::bigint`,
      params,
    );
    return rows[0];
  }

  const { rows } = await pool.query(
    `UPDATE shifts SET ${sets.join(', ')} WHERE id = $${i}::bigint RETURNING *`,
    params,
  );
  return rows[0];
};

// Deletes a shift with automatic cleanup of roster references and trades
// Can be called with just shiftId (auto-detects roster) or with explicit rosterId
export const deleteShift = async (
  shiftId: number,
  options?: { rosterId?: string; cancelTrades?: boolean },
) => {
  const shiftIdNum = Number(shiftId);

  let rosterId = options?.rosterId;

  if (!rosterId) {
    const { rows: shiftRows } = await pool.query(
      `SELECT roster_id FROM shifts WHERE id = $1::bigint`,
      [shiftIdNum],
    );
    if (shiftRows.length === 0) {
      throw new Error(`Failed to fetch shift: shift not found`);
    }
    rosterId = shiftRows[0].roster_id;
  }

  if (rosterId) {
    const { rows: rosterRows } = await pool.query(
      `SELECT shifts FROM rosters WHERE id = $1::bigint`,
      [rosterId],
    );
    if (rosterRows.length === 0) {
      throw new Error(`Failed to fetch roster: roster not found`);
    }

    const currentShifts: number[] = rosterRows[0].shifts || [];
    const updatedShifts = currentShifts.filter((id) => id !== shiftIdNum);

    await pool.query(
      `UPDATE rosters SET shifts = $2::jsonb WHERE id = $1::bigint`,
      [rosterId, JSON.stringify(updatedShifts)],
    );
  }

  if (options?.cancelTrades) {
    // Bulk-cancel all trades for this posted shift (replaces the N+1
    // per-trade update loop).
    await pool.query(
      `UPDATE trades
       SET manager_review_status = 'rejected', owner_review_status = 'rejected'
       WHERE posted_shift_id = $1::bigint`,
      [shiftIdNum],
    );
  }

  await pool.query(`DELETE FROM shifts WHERE id = $1::bigint`, [shiftIdNum]);
};
