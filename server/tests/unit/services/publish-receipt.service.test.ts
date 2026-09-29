jest.mock('../../../src/data-access/publish-receipt.repository', () => ({
  insertReceipt: jest.fn(async () => 42),
  listReceipts: jest.fn(async () => []),
  getReceipt: jest.fn(async () => null),
}));

import {
  PublishReceiptService,
  snapshotShifts,
} from '../../../src/services/publish-receipt.service';
import { insertReceipt } from '../../../src/data-access/publish-receipt.repository';
import type { Shift } from '../../../../shared/types/shift.types';
import type { RosterPublishPreview } from '../../../../shared/types/roster.types';

const shift = (
  id: string,
  start: string,
  end: string,
  who?: [string, string],
): Shift => ({
  id,
  employee_id: who ? `${who[0].toLowerCase()}-id` : (null as unknown as string),
  company_id: 'co-1',
  time_start: start,
  time_end: end,
  location: '',
  role_tag: 'employee',
  status: 'scheduled' as Shift['status'],
  created_at: start,
  is_trading: false,
  employee: who ? { first_name: who[0], last_name: who[1] } : undefined,
});

const week: Shift[] = [
  // Sat 10 Oct 16:00-21:00 AEDT
  shift('2', '2026-10-10T05:00:00.000Z', '2026-10-10T10:00:00.000Z', [
    'Jordan',
    'Tan',
  ]),
  // Mon 5 Oct 06:00-11:00 AEDT
  shift('1', '2026-10-04T19:00:00.000Z', '2026-10-05T00:00:00.000Z', [
    'Sara',
    'Kaur',
  ]),
  // Mon 5 Oct 11:00-16:00, Jordan again
  shift('3', '2026-10-05T00:00:00.000Z', '2026-10-05T05:00:00.000Z', [
    'Jordan',
    'Tan',
  ]),
  // Sun 11 Oct 06:00-11:00, open
  shift('4', '2026-10-10T19:00:00.000Z', '2026-10-11T00:00:00.000Z'),
];

describe('snapshotShifts', () => {
  it('lists shifts on the venue clock in order, with open ones unnamed', () => {
    const { shifts } = snapshotShifts(week, 'Australia/Sydney');
    expect(shifts.map((s) => `${s.date} ${s.startTime}-${s.endTime}`)).toEqual([
      '2026-10-05 06:00-11:00',
      '2026-10-05 11:00-16:00',
      '2026-10-10 16:00-21:00',
      '2026-10-11 06:00-11:00',
    ]);
    expect(shifts[3].employeeName).toBeNull();
    expect(shifts[0].hours).toBe(5);
  });

  it('totals hours per person, busiest first', () => {
    const { hoursByPerson } = snapshotShifts(week, 'Australia/Sydney');
    expect(hoursByPerson).toEqual([
      { employeeName: 'Jordan Tan', hours: 10, shifts: 2 },
      { employeeName: 'Sara Kaur', hours: 5, shifts: 1 },
    ]);
  });
});

describe('PublishReceiptService.record', () => {
  it('stores local week dates, the limits in force and what the check found', async () => {
    const preview: RosterPublishPreview = {
      weekStart: '2026-10-04T13:00:00.000Z',
      weekEnd: '2026-10-11T12:59:59.999Z',
      rosterIds: [1],
      totalShifts: 4,
      assignedShifts: 3,
      unassignedShifts: 1,
      totalHours: 20,
      staffCount: 2,
      violations: [],
      alreadyPublished: false,
      emailEnabled: false,
    };
    const id = await PublishReceiptService.record({
      companyId: 'co-1',
      publishedBy: 'owner',
      weekStart: new Date('2026-10-04T13:00:00.000Z'),
      weekEnd: new Date('2026-10-11T12:59:59.999Z'),
      timezone: 'Australia/Sydney',
      limits: { maxDailyHours: 12, maxMonthlyHours: 152, minRestHours: 10 },
      preview,
      shifts: week,
    });
    expect(id).toBe(42);
    const saved = (insertReceipt as jest.Mock).mock.calls[0][0];
    expect(saved).toMatchObject({
      companyId: 'co-1',
      publishedBy: 'owner',
      weekStart: '2026-10-05',
      weekEnd: '2026-10-11',
      limits: { maxDailyHours: 12, maxMonthlyHours: 152, minRestHours: 10 },
      totals: { totalShifts: 4, assignedShifts: 3, unassignedShifts: 1 },
      violations: [],
    });
    expect(saved.shifts).toHaveLength(4);
  });
});

describe('PublishReceiptService.get', () => {
  it('refuses a receipt that is not this venue’s', async () => {
    await expect(PublishReceiptService.get('co-1', 999)).rejects.toThrow(
      /No such receipt/,
    );
  });
});
