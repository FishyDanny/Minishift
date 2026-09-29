jest.mock('../../../src/data-access/roster-week.repository', () => ({
  getOpenShiftsBetween: jest.fn(async () => [
    {
      id: '5',
      time_start: new Date('2026-09-30T20:00:00.000Z'),
      time_end: new Date('2026-10-01T01:00:00.000Z'),
      role_tag: 'employee',
    },
  ]),
  getAssignedShiftsBetween: jest.fn(async () => []),
  getAvailabilityOverlapping: jest.fn(async () => [
    {
      employee_id: 'sara',
      start: new Date('2026-09-30T20:00:00.000Z'),
      end: new Date('2026-10-01T06:00:00.000Z'),
    },
    {
      employee_id: 'sara',
      start: new Date('2026-10-04T19:00:00.000Z'),
      end: new Date('2026-10-05T05:00:00.000Z'),
    },
    {
      employee_id: 'sam',
      start: new Date('2026-10-10T20:00:00.000Z'),
      end: new Date('2026-10-11T10:00:00.000Z'),
    },
  ]),
}));

import {
  venueSolveWindow,
  openShiftsForSolve,
  assignedShiftsForSolve,
  availabilityForSolve,
} from '../../../src/services/solve-window.service';
import {
  getOpenShiftsBetween,
  getAssignedShiftsBetween,
  getAvailabilityOverlapping,
} from '../../../src/data-access/roster-week.repository';

describe('venueSolveWindow', () => {
  it('bounds October in Sydney by local midnight at each end', () => {
    const w = venueSolveWindow('Australia/Sydney', 2026, 10);
    expect(w.start.toISOString()).toBe('2026-09-30T14:00:00.000Z');
    expect(w.end.toISOString()).toBe('2026-10-31T13:00:00.000Z');
    expect(w.offsetAtStartHours).toBe(10);
  });
});

describe('solver inputs', () => {
  const w = venueSolveWindow('Australia/Sydney', 2026, 10);

  it('offers a 06:00 opening on the 1st to the solver', async () => {
    const shifts = await openShiftsForSolve('co-1', w);
    expect(getOpenShiftsBetween).toHaveBeenCalledWith(
      'co-1',
      '2026-09-30T14:00:00.000Z',
      '2026-10-31T13:00:00.000Z',
    );
    expect(shifts).toEqual([
      {
        id: 5,
        start: '2026-09-30T20:00:00.000Z',
        end: '2026-10-01T01:00:00.000Z',
        role_tag: 'employee',
      },
    ]);
  });

  it('reads assigned shifts a day either side of the month for rest checks', async () => {
    await assignedShiftsForSolve('co-1', w);
    expect(getAssignedShiftsBetween).toHaveBeenCalledWith(
      'co-1',
      '2026-09-29T14:00:00.000Z',
      '2026-11-01T13:00:00.000Z',
    );
  });

  it('keeps availability on the morning of the 1st and groups it by person', async () => {
    const avail = await availabilityForSolve('co-1', w);
    expect(getAvailabilityOverlapping).toHaveBeenCalledWith(
      'co-1',
      '2026-09-30T14:00:00.000Z',
      '2026-10-31T13:00:00.000Z',
    );
    expect(Object.keys(avail).sort()).toEqual(['sam', 'sara']);
    expect(avail.sara[0].start).toBe('2026-09-30T20:00:00.000Z');
    expect(avail.sara).toHaveLength(2);
  });
});
