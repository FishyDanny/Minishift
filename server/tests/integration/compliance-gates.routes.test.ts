import request from 'supertest';
import express, { Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { mockData, resetMockData } from '../helpers/mockDatabase';
import {
  createTestShift,
  createTestTrade,
  createTestUser,
} from '../helpers/factories';
import { Role, Employee } from '../../../shared/types/user.types';
import type { Shift, ShiftStatus } from '../../../shared/types/shift.types';
import type { AuthRequest } from '../../src/types/auth-request';

/**
 * Every write that puts a shift on someone's roster has to pass the same
 * labour-law check as a manual assignment: the venue's daily cap, monthly cap
 * and minimum rest between days (owner decision, MS-4 decision 1).
 *
 * The other route suites replace ComplianceService with a stub that always
 * says yes. This one runs the real check against the in-memory tables, so a
 * breach here is a real breach of the default 12h / 152h / 10h limits in the
 * venue's timezone (Australia/Sydney).
 *
 * All dates are in June 2026, when Sydney is on AEST (UTC+10) all month.
 */

interface ShiftUpdates {
  time_start?: Date;
  time_end?: Date;
  location?: string;
  role_tag?: string;
  status?: ShiftStatus;
  employee_id?: string | null;
}

jest.mock('../../src/data-access/tenancy.repository', () =>
  jest.requireActual('../helpers/tenancyMock').tenancyMock(),
);

jest.mock('../../src/middleware/auth.middleware', () => ({
  requireAuth: (req: AuthRequest, res: Response, next: NextFunction) => {
    const { mockData: data } = jest.requireActual<
      typeof import('../helpers/mockDatabase')
    >('../helpers/mockDatabase');
    const id = req.headers['x-employee-id'];
    const user = typeof id === 'string' ? data.profiles.get(id) : undefined;
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    req.user = user;
    next();
  },
}));

jest.mock('../../src/data-access/settings.repository', () => {
  const { testCompanySettings } = jest.requireActual('../helpers/mockSettings');
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

// The shift repository, answered from the in-memory tables. Only what these
// routes reach is here.
jest.mock('../../src/data-access/shift.repository', () => {
  const { mockData: data } = jest.requireActual<
    typeof import('../helpers/mockDatabase')
  >('../helpers/mockDatabase');
  const shiftOf = (id: number | string) => data.shifts.get(String(id));

  return {
    getShiftById: jest.fn(async (id: number | string) => shiftOf(id) ?? null),

    // Like the real query: this person's scheduled shifts only. Order is left
    // to the caller, which is why it is not sorted here.
    getScheduledShiftsByEmployee: jest.fn(async (employeeId: string) =>
      Array.from(data.shifts.values()).filter(
        (s) => s.employee_id === employeeId && s.status === 'scheduled',
      ),
    ),

    assignShift: jest.fn(async (shift: Shift, employeeId: string) => {
      const row = shiftOf(shift.id);
      if (!row) throw new Error(`Failed to assign shift ${shift.id}`);
      row.employee_id = employeeId;
      return row;
    }),

    updateShiftEmployee: jest.fn(
      async (shiftId: number | string, employeeId: string) => {
        const row = shiftOf(shiftId);
        if (row) row.employee_id = employeeId;
      },
    ),

    updateShift: jest.fn(async (shiftId: number, updates: ShiftUpdates) => {
      const row = shiftOf(shiftId);
      if (!row) return undefined;
      if (updates.time_start !== undefined) row.time_start = updates.time_start;
      if (updates.time_end !== undefined) row.time_end = updates.time_end;
      if (updates.location !== undefined) row.location = updates.location;
      if (updates.role_tag !== undefined) row.role_tag = updates.role_tag;
      if (updates.status !== undefined) row.status = updates.status;
      if (updates.employee_id !== undefined) {
        row.employee_id = updates.employee_id as string;
      }
      return row;
    }),

    getTradeRequestById: jest.fn(async (id: string) => {
      const trade = data.trades.get(id);
      if (!trade) throw new Error('Trade request not found');
      return trade;
    }),

    approveTradeRequest: jest.fn(async (id: string, managerId: string) => {
      const trade = data.trades.get(id);
      if (!trade) throw new Error('Failed to fetch trade');
      trade.manager_review_status = 'approved';
      trade.reviewed_by = managerId;
      const posted = shiftOf(trade.posted_shift_id);
      if (posted) posted.is_trading = false;
    }),

    swapShiftEmployees: jest.fn(
      async (
        postedShiftId: number,
        offeredShiftId: number,
        offeringEmployeeId: string,
        shiftOwnerId: string,
      ) => {
        const posted = shiftOf(postedShiftId);
        const offered = shiftOf(offeredShiftId);
        if (posted) posted.employee_id = offeringEmployeeId;
        if (offered) offered.employee_id = shiftOwnerId;
      },
    ),
  };
});

import shiftRoutes from '../../src/routes/shift.routes';

const app = express();
app.use(express.json());
app.use('/shifts', shiftRoutes);

const COMPANY = 'test-company-123';

/** An instant in Sydney during June 2026 (AEST, UTC+10). */
const aest = (day: string, time: string): Date =>
  new Date(`2026-06-${day}T${time}:00+10:00`);

/** A shift in the test company. `null` is an open shift. */
const shift = (
  id: string,
  employeeId: string | null,
  start: Date,
  end: Date,
): Shift =>
  createTestShift({
    id,
    // The shared Shift type says string; an open shift's column is null.
    employee_id: employeeId as string,
    company_id: COMPANY,
    time_start: start,
    time_end: end,
    status: 'scheduled',
  });

/** The body the calendar's edit dialog sends: every field, every time. */
const calendarEdit = (
  s: Shift,
  changes: Partial<Record<string, string | number | null>> = {},
) => ({
  shiftId: Number(s.id),
  time_start: new Date(s.time_start).toISOString(),
  time_end: new Date(s.time_end).toISOString(),
  location: s.location,
  role_tag: s.role_tag,
  status: s.status,
  employee_id: s.employee_id,
  ...changes,
});

describe('Compliance on every write that rosters someone', () => {
  let manager: Employee;
  let alice: Employee;
  let bob: Employee;

  beforeEach(() => {
    resetMockData();
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    manager = createTestUser({ id: 'manager-1', role: Role.Manager });
    alice = createTestUser({ id: 'alice-1', first_name: 'Alice' });
    bob = createTestUser({ id: 'bob-1', first_name: 'Bob' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('PATCH /shifts/assignShift (the reference path)', () => {
    it('refuses a non-compliant assignment and says why in the error', async () => {
      shift('400', alice.id, aest('15', '14:00'), aest('15', '23:00'));
      shift('401', null, aest('16', '06:00'), aest('16', '14:00'));

      const res = await request(app)
        .patch('/shifts/assignShift')
        .set(authHeaders(manager.id))
        .send({ shiftId: 401, employeeId: alice.id });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.warnings).toEqual([
        expect.stringMatching(/less than 10 hrs/),
      ]);
      expect(res.body.error).toMatch(/less than 10 hrs/);
      expect(mockData.shifts.get('401')?.employee_id).toBeNull();
    });
  });

  describe('PATCH /shifts/bulk-assign', () => {
    it('refuses a batch with a rest breach, assigns nothing, and names the item and the rule', async () => {
      // Alice finishes at 23:00 on Monday; shift 101 starts at 06:00 Tuesday.
      shift('100', alice.id, aest('15', '14:00'), aest('15', '23:00'));
      shift('101', null, aest('16', '06:00'), aest('16', '14:00'));
      shift('102', null, aest('18', '09:00'), aest('18', '17:00'));

      const res = await request(app)
        .patch('/shifts/bulk-assign')
        .set(authHeaders(manager.id))
        .send({
          assignments: [
            { shift_id: 101, employee_id: alice.id },
            { shift_id: 102, employee_id: bob.id },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.results).toEqual([
        {
          shift_id: 101,
          employee_id: alice.id,
          compliant: false,
          warnings: [expect.stringMatching(/less than 10 hrs/)],
        },
        { shift_id: 102, employee_id: bob.id, compliant: true, warnings: [] },
      ]);
      expect(res.body.error).toMatch(/shift 101/i);
      expect(res.body.error).toMatch(/less than 10 hrs/);
      expect(res.body.error).not.toMatch(/shift 102/i);
      expect(mockData.shifts.get('101')?.employee_id).toBeNull();
      expect(mockData.shifts.get('102')?.employee_id).toBeNull();
    });

    it('counts the earlier assignments in the same request', async () => {
      // Seven hours each, on the same Wednesday: fine alone, 14 hours together.
      shift('110', null, aest('17', '06:00'), aest('17', '13:00'));
      shift('111', null, aest('17', '15:00'), aest('17', '22:00'));

      const res = await request(app)
        .patch('/shifts/bulk-assign')
        .set(authHeaders(manager.id))
        .send({
          assignments: [
            { shift_id: 110, employee_id: alice.id },
            { shift_id: 111, employee_id: alice.id },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.results).toEqual([
        { shift_id: 110, employee_id: alice.id, compliant: true, warnings: [] },
        {
          shift_id: 111,
          employee_id: alice.id,
          compliant: false,
          warnings: [expect.stringMatching(/daily cap will exceed 12 hrs/)],
        },
      ]);
      expect(mockData.shifts.get('110')?.employee_id).toBeNull();
      expect(mockData.shifts.get('111')?.employee_id).toBeNull();
    });

    it('assigns a compliant batch and reports every item', async () => {
      shift('120', null, aest('18', '09:00'), aest('18', '17:00'));
      shift('121', null, aest('19', '09:00'), aest('19', '17:00'));

      const res = await request(app)
        .patch('/shifts/bulk-assign')
        .set(authHeaders(manager.id))
        .send({
          assignments: [
            { shift_id: 120, employee_id: alice.id },
            { shift_id: 121, employee_id: alice.id },
          ],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.results).toEqual([
        { shift_id: 120, employee_id: alice.id, compliant: true, warnings: [] },
        { shift_id: 121, employee_id: alice.id, compliant: true, warnings: [] },
      ]);
      expect(mockData.shifts.get('120')?.employee_id).toBe(alice.id);
      expect(mockData.shifts.get('121')?.employee_id).toBe(alice.id);
    });

    it('still answers an id from another company with a plain 404', async () => {
      const outsider = createTestUser({
        id: 'outsider-1',
        company_id: 'other-company-999',
      });
      shift('130', null, aest('18', '09:00'), aest('18', '17:00'));

      const res = await request(app)
        .patch('/shifts/bulk-assign')
        .set(authHeaders(manager.id))
        .send({ assignments: [{ shift_id: 130, employee_id: outsider.id }] });

      expect(res.status).toBe(404);
      expect(res.body.results).toBeUndefined();
      expect(mockData.shifts.get('130')?.employee_id).toBeNull();
    });
  });

  describe('PATCH /shifts/update', () => {
    it('refuses moving an assigned shift to leave under 10 hours rest, and keeps it as it was', async () => {
      shift('200', alice.id, aest('15', '14:00'), aest('15', '23:00'));
      const moved = shift(
        '201',
        alice.id,
        aest('17', '09:00'),
        aest('17', '17:00'),
      );

      const res = await request(app)
        .patch('/shifts/update')
        .set(authHeaders(manager.id))
        .send(
          calendarEdit(moved, {
            time_start: aest('16', '06:00').toISOString(),
            time_end: aest('16', '14:00').toISOString(),
          }),
        );

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.warnings).toEqual([
        expect.stringMatching(/less than 10 hrs/),
      ]);
      expect(res.body.error).toMatch(/less than 10 hrs/);
      expect(mockData.shifts.get('201')?.time_start).toEqual(
        aest('17', '09:00'),
      );
    });

    it('refuses handing a shift to someone it would put over the daily cap', async () => {
      shift('210', bob.id, aest('17', '06:00'), aest('17', '13:00'));
      const evening = shift(
        '211',
        alice.id,
        aest('17', '15:00'),
        aest('17', '22:00'),
      );

      const res = await request(app)
        .patch('/shifts/update')
        .set(authHeaders(manager.id))
        .send(calendarEdit(evening, { employee_id: bob.id }));

      expect(res.status).toBe(400);
      expect(res.body.warnings).toEqual([
        expect.stringMatching(/daily cap will exceed 12 hrs/),
      ]);
      expect(mockData.shifts.get('211')?.employee_id).toBe(alice.id);
    });

    it('refuses stretching an assigned shift past the daily limit', async () => {
      const day = shift(
        '220',
        alice.id,
        aest('18', '09:00'),
        aest('18', '17:00'),
      );

      const res = await request(app)
        .patch('/shifts/update')
        .set(authHeaders(manager.id))
        .send(
          calendarEdit(day, {
            time_start: aest('18', '06:00').toISOString(),
            time_end: aest('18', '19:00').toISOString(),
          }),
        );

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/12 h/);
      expect(mockData.shifts.get('220')?.time_end).toEqual(aest('18', '17:00'));
    });

    it('refuses stretching an open shift past the daily limit, as creating one would', async () => {
      const open = shift('221', null, aest('18', '09:00'), aest('18', '17:00'));

      const res = await request(app)
        .patch('/shifts/update')
        .set(authHeaders(manager.id))
        .send(
          calendarEdit(open, {
            time_start: aest('18', '06:00').toISOString(),
            time_end: aest('18', '19:00').toISOString(),
          }),
        );

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/12 h/);
      expect(mockData.shifts.get('221')?.time_end).toEqual(aest('18', '17:00'));
    });

    it('moves a shift within the limits without counting its old times against it', async () => {
      // Seven hours moved an hour later: counted twice it would look like 14.
      const s = shift(
        '230',
        alice.id,
        aest('17', '06:00'),
        aest('17', '13:00'),
      );

      const res = await request(app)
        .patch('/shifts/update')
        .set(authHeaders(manager.id))
        .send(
          calendarEdit(s, {
            time_start: aest('17', '07:00').toISOString(),
            time_end: aest('17', '14:00').toISOString(),
          }),
        );

      expect(res.status).toBe(200);
      expect(mockData.shifts.get('230')?.time_start).toEqual(
        aest('17', '07:00'),
      );
    });

    it('saves an edit that leaves the hours and the person alone', async () => {
      shift('240', alice.id, aest('15', '14:00'), aest('15', '23:00'));
      // Already 7 hours after shift 240: an old breach, not this edit's doing.
      const s = shift(
        '241',
        alice.id,
        aest('16', '06:00'),
        aest('16', '14:00'),
      );

      const res = await request(app)
        .patch('/shifts/update')
        .set(authHeaders(manager.id))
        .send(calendarEdit(s, { location: 'Bar' }));

      expect(res.status).toBe(200);
      expect(mockData.shifts.get('241')?.location).toBe('Bar');
    });
  });

  describe('POST /shifts/manager-action (approve)', () => {
    const acceptedTrade = (posted: Shift, offered: Shift) =>
      createTestTrade({
        id: 'trade-1',
        company_id: COMPANY,
        posted_shift_id: Number(posted.id),
        offered_shift_id: Number(offered.id),
        shift_owner_id: posted.employee_id,
        offering_employee_id: offered.employee_id,
        owner_review_status: 'accepted',
        manager_review_status: 'pending',
      });

    it('refuses a swap that leaves the person taking the shift under 10 hours rest, and leaves the trade pending', async () => {
      const posted = shift(
        '300',
        alice.id,
        aest('16', '06:00'),
        aest('16', '14:00'),
      );
      const offered = shift(
        '301',
        bob.id,
        aest('18', '09:00'),
        aest('18', '17:00'),
      );
      // Bob was given a late Monday after he made the offer.
      shift('302', bob.id, aest('15', '14:00'), aest('15', '23:00'));
      const trade = acceptedTrade(posted, offered);

      const res = await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({ tradeRequestId: trade.id, action: 'approve' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.warnings).toEqual([
        expect.stringMatching(/less than 10 hrs/),
      ]);
      expect(res.body.error).toMatch(/less than 10 hrs/);
      expect(mockData.trades.get(trade.id)?.manager_review_status).toBe(
        'pending',
      );
      expect(mockData.shifts.get('300')?.employee_id).toBe(alice.id);
      expect(mockData.shifts.get('301')?.employee_id).toBe(bob.id);
    });

    it('refuses a swap that breaks the rest rule for the shift owner', async () => {
      const posted = shift(
        '310',
        alice.id,
        aest('19', '09:00'),
        aest('19', '17:00'),
      );
      const offered = shift(
        '311',
        bob.id,
        aest('18', '06:00'),
        aest('18', '14:00'),
      );
      // Alice finishes at 23:00 the night before the shift she would get.
      shift('312', alice.id, aest('17', '14:00'), aest('17', '23:00'));
      const trade = acceptedTrade(posted, offered);

      const res = await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({ tradeRequestId: trade.id, action: 'approve' });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/shift owner/);
      expect(res.body.warnings).toEqual([
        expect.stringMatching(/less than 10 hrs/),
      ]);
      expect(mockData.trades.get(trade.id)?.manager_review_status).toBe(
        'pending',
      );
      expect(mockData.shifts.get('310')?.employee_id).toBe(alice.id);
      expect(mockData.shifts.get('311')?.employee_id).toBe(bob.id);
    });

    it('approves a compliant swap', async () => {
      const posted = shift(
        '320',
        alice.id,
        aest('16', '09:00'),
        aest('16', '17:00'),
      );
      const offered = shift(
        '321',
        bob.id,
        aest('18', '09:00'),
        aest('18', '17:00'),
      );
      const trade = acceptedTrade(posted, offered);

      const res = await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({ tradeRequestId: trade.id, action: 'approve' });

      expect(res.status).toBe(200);
      expect(mockData.trades.get(trade.id)?.manager_review_status).toBe(
        'approved',
      );
      expect(mockData.shifts.get('320')?.employee_id).toBe(bob.id);
      expect(mockData.shifts.get('321')?.employee_id).toBe(alice.id);
    });
  });
});
