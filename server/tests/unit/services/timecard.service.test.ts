const repo = {
  getOpenCard: jest.fn(),
  getRosteredSlots: jest.fn(),
  insertCard: jest.fn(),
  closeCard: jest.fn(),
  insertEvent: jest.fn(),
  getCard: jest.fn(),
  updateCard: jest.fn(),
  decideCard: jest.fn(),
  getWorkedIntervals: jest.fn(),
  getRoundingMinutes: jest.fn(),
  listExportable: jest.fn(),
  createExportBatch: jest.fn(),
  listCards: jest.fn(),
};
jest.mock('../../../src/data-access/timecard.repository', () => ({
  getOpenCard: (...a: unknown[]) => repo.getOpenCard(...a),
  getRosteredSlots: (...a: unknown[]) => repo.getRosteredSlots(...a),
  insertCard: (...a: unknown[]) => repo.insertCard(...a),
  closeCard: (...a: unknown[]) => repo.closeCard(...a),
  insertEvent: (...a: unknown[]) => repo.insertEvent(...a),
  getCard: (...a: unknown[]) => repo.getCard(...a),
  updateCard: (...a: unknown[]) => repo.updateCard(...a),
  decideCard: (...a: unknown[]) => repo.decideCard(...a),
  getWorkedIntervals: (...a: unknown[]) => repo.getWorkedIntervals(...a),
  getRoundingMinutes: (...a: unknown[]) => repo.getRoundingMinutes(...a),
  listExportable: (...a: unknown[]) => repo.listExportable(...a),
  createExportBatch: (...a: unknown[]) => repo.createExportBatch(...a),
  listCards: (...a: unknown[]) => repo.listCards(...a),
}));
const mockSettings = jest.fn();
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: (...a: unknown[]) => mockSettings(...a),
}));

import {
  TimecardService,
  type Actor,
} from '../../../src/services/timecard.service';
import { Role } from '../../../../shared/types/user.types';
import type { Timecard } from '../../../../shared/types/timecard.types';

const ID = '11111111-1111-4111-8111-111111111111';
const staff: Actor = {
  id: 'sara',
  name: 'Sara Kaur',
  companyId: 'co-1',
  role: Role.Employee,
};
const manager: Actor = {
  id: 'mgr',
  name: 'Dana Owner',
  companyId: 'co-1',
  role: Role.Manager,
};
const owner: Actor = { ...manager, id: 'own', role: Role.Admin };

const card = (over: Partial<Timecard> = {}): Timecard => ({
  id: ID,
  employeeId: 'sara',
  employeeName: 'Sara Kaur',
  shiftId: 1,
  clockInAt: '2026-10-04T19:00:00.000Z',
  clockOutAt: '2026-10-05T03:00:00.000Z',
  recordedClockInAt: '2026-10-04T19:00:00.000Z',
  recordedClockOutAt: '2026-10-05T03:00:00.000Z',
  breakMinutes: 30,
  status: 'pending',
  source: 'self',
  flags: [],
  employeeNote: null,
  decidedByName: null,
  decidedAt: null,
  decisionReason: null,
  exported: false,
  workedMinutes: 450,
  ...over,
});
const slot = {
  id: 1,
  start: new Date('2026-10-04T19:00:00Z'),
  end: new Date('2026-10-05T03:00:00Z'),
  roleTag: 'employee',
};
const events = () => repo.insertEvent.mock.calls.map((c) => c[0].type);

describe('clocking in and out', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockSettings.mockResolvedValue({
      maxDailyHours: 12,
      maxMonthlyHours: 152,
      minRestHours: 10,
      timezone: 'Australia/Sydney',
    });
    repo.getRosteredSlots.mockResolvedValue([slot]);
    repo.getWorkedIntervals.mockResolvedValue([]);
    repo.insertCard.mockImplementation(async (c) =>
      card({ status: 'open', clockOutAt: null, flags: c.flags }),
    );
  });

  it('uses the server clock: the time on the card is the time the server was given, never the request', async () => {
    const now = new Date('2026-10-04T19:05:00Z');
    await TimecardService.clockIn(staff, now);
    expect(repo.insertCard.mock.calls[0][0]).toMatchObject({
      clockInAt: now,
      source: 'self',
      status: 'open',
      shiftId: 1,
      flags: [],
    });
    expect(TimecardService.clockIn.length).toBeLessThanOrEqual(2);
  });

  it('allows a clock-in outside any rostered shift, flagged and never blocked', async () => {
    repo.getRosteredSlots.mockResolvedValue([]);
    await TimecardService.clockIn(staff, new Date('2026-10-04T12:00:00Z'));
    expect(repo.insertCard.mock.calls[0][0]).toMatchObject({
      shiftId: null,
      flags: ['unrostered'],
    });
  });

  it('refuses a second clock-in with 409, whatever the device', async () => {
    repo.insertCard.mockRejectedValue(
      Object.assign(new Error('dup'), { code: '23505' }),
    );
    await expect(TimecardService.clockIn(staff)).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('refuses a clock-out when nothing is open', async () => {
    repo.getOpenCard.mockResolvedValue(null);
    await expect(
      TimecardService.clockOut(staff, undefined),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('clocks out with the server clock, flags a long day, and records the event', async () => {
    repo.getOpenCard.mockResolvedValue(
      card({ status: 'open', clockOutAt: null, flags: [] }),
    );
    repo.closeCard.mockImplementation(async (_c, _i, _at, _n, flags) =>
      card({ flags }),
    );
    const out = await TimecardService.clockOut(
      staff,
      'busy night',
      new Date('2026-10-05T10:00:00Z'),
    );
    // 06:00 to 21:00 in Sydney is 15 hours: over the 12-hour day, flagged, not refused.
    expect(out.flags).toContain('over_daily');
    expect(repo.closeCard.mock.calls[0][2]).toEqual(
      new Date('2026-10-05T10:00:00Z'),
    );
    expect(events()).toEqual(['clocked_out']);
  });
});

describe('edits and decisions', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockSettings.mockResolvedValue({
      maxDailyHours: 12,
      maxMonthlyHours: 152,
      minRestHours: 10,
      timezone: 'Australia/Sydney',
    });
    repo.getRosteredSlots.mockResolvedValue([slot]);
    repo.getWorkedIntervals.mockResolvedValue([]);
    repo.getCard.mockResolvedValue(card());
  });

  it('is for managers only, and an edit always needs a reason', async () => {
    await expect(
      TimecardService.edit(staff, ID, { reason: 'x' }),
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      TimecardService.edit(manager, ID, { breakMinutes: 20 }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(repo.updateCard).not.toHaveBeenCalled();
  });

  it('keeps the before and after of an edit and marks the card edited', async () => {
    repo.updateCard.mockImplementation(async (_c, _i, p) =>
      card({ breakMinutes: p.breakMinutes, flags: p.flags }),
    );
    const out = await TimecardService.edit(manager, ID, {
      breakMinutes: 45,
      reason: 'Break was 45 minutes',
    });
    expect(out.flags).toContain('edited');
    const event = repo.insertEvent.mock.calls[0][0];
    expect(event).toMatchObject({
      type: 'edited',
      reason: 'Break was 45 minutes',
    });
    expect(event.before.breakMinutes).toBe(30);
    expect(event.after.breakMinutes).toBe(45);
  });

  it('refuses to edit an approved or an exported card', async () => {
    repo.getCard.mockResolvedValue(card({ status: 'approved' }));
    await expect(
      TimecardService.edit(manager, ID, { breakMinutes: 20, reason: 'x' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    repo.getCard.mockResolvedValue(card({ exported: true }));
    await expect(
      TimecardService.edit(manager, ID, { breakMinutes: 20, reason: 'x' }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('approves a clean card with no reason, and records who and when', async () => {
    repo.decideCard.mockResolvedValue(card({ status: 'approved' }));
    await TimecardService.approve(manager, ID, undefined);
    expect(repo.decideCard).toHaveBeenCalledWith(
      'co-1',
      ID,
      'pending',
      'approved',
      manager,
      null,
    );
    expect(events()).toEqual(['approved']);
  });

  it('needs a reason to approve a flagged card, and always to reject one', async () => {
    repo.getCard.mockResolvedValue(card({ flags: ['outside_shift'] }));
    await expect(
      TimecardService.approve(manager, ID, ''),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      TimecardService.reject(manager, ID, undefined),
    ).rejects.toMatchObject({ statusCode: 400 });
    repo.decideCard.mockResolvedValue(
      card({ status: 'approved', flags: ['outside_shift'] }),
    );
    await TimecardService.approve(
      manager,
      ID,
      'Stayed to close, agreed with Sara',
    );
    expect(repo.decideCard.mock.calls[0][5]).toBe(
      'Stayed to close, agreed with Sara',
    );
  });

  it('stops a manager approving their own card, but not the owner', async () => {
    repo.getCard.mockResolvedValue(card({ employeeId: 'mgr' }));
    await expect(
      TimecardService.approve(manager, ID, undefined),
    ).rejects.toMatchObject({ statusCode: 403 });
    repo.getCard.mockResolvedValue(card({ employeeId: 'own' }));
    repo.decideCard.mockResolvedValue(card({ status: 'approved' }));
    await expect(
      TimecardService.approve(owner, ID, undefined),
    ).resolves.toBeDefined();
  });

  it('lets only the owner reopen an approved card, with a reason', async () => {
    await expect(
      TimecardService.reopen(manager, ID, 'x'),
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(TimecardService.reopen(owner, ID, '')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('answers 404 for another company’s id, or one that is not an id', async () => {
    repo.getCard.mockResolvedValue(null);
    await expect(
      TimecardService.approve(manager, ID, undefined),
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      TimecardService.approve(manager, 'nope', undefined),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('payroll export', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockSettings.mockResolvedValue({
      maxDailyHours: 12,
      maxMonthlyHours: 152,
      minRestHours: 10,
      timezone: 'Australia/Sydney',
    });
    repo.getRoundingMinutes.mockResolvedValue(15);
    repo.listExportable.mockResolvedValue([
      card({
        status: 'approved',
        employeeName: '=CMD()',
        decidedByName: 'Dana Owner',
        decidedAt: '2026-10-06T00:00:00.000Z',
        workedMinutes: 452,
        flags: ['edited'],
      }),
    ]);
    repo.createExportBatch.mockResolvedValue('batch-1');
  });

  it('writes raw and rounded paid hours side by side, in the venue’s time, formula-safe', async () => {
    const { csv, rowCount } = await TimecardService.exportCsv(
      manager,
      { from: '2026-10-05', to: '2026-10-11' },
      false,
    );
    const [header, row] = csv.trimEnd().split('\r\n');
    expect(
      header.startsWith(
        'Employee,Date,Start,End,Unpaid break (min),Raw hours,Paid hours,Rounding (min)',
      ),
    ).toBe(true);
    expect(row).toContain(
      "'=CMD(),2026-10-05,06:00,14:00,30,7.53,7.5,15,edited",
    );
    expect(rowCount).toBe(1);
  });

  it('is a preview until committed: nothing is locked, then the batch locks exactly these cards', async () => {
    await TimecardService.exportCsv(
      manager,
      { from: '2026-10-05', to: '2026-10-11' },
      false,
    );
    expect(repo.createExportBatch).not.toHaveBeenCalled();
    await TimecardService.exportCsv(
      manager,
      { from: '2026-10-05', to: '2026-10-11' },
      true,
    );
    expect(repo.createExportBatch.mock.calls[0][4]).toEqual([ID]);
    expect(repo.createExportBatch.mock.calls[0][5]).toBe(450);
  });

  it('is for managers, needs both dates, and caps the range', async () => {
    await expect(
      TimecardService.exportCsv(
        staff,
        { from: '2026-10-05', to: '2026-10-11' },
        false,
      ),
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      TimecardService.exportCsv(manager, { from: '2026-10-05' }, false),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      TimecardService.exportCsv(
        manager,
        { from: '2026-01-01', to: '2026-10-11' },
        false,
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
