import {
  RECEIPT_CSV_HEADER,
  receiptsCsv,
} from '../../../src/services/receipt-csv.service';
import type { PublishReceipt } from '../../../../shared/types/receipt.types';

const receipt = (over: Partial<PublishReceipt> = {}): PublishReceipt => ({
  id: 7,
  publishedAt: '2026-10-04T10:15:00.000Z',
  publishedByName: 'Dana Owner',
  weekStart: '2026-10-05',
  weekEnd: '2026-10-11',
  timezone: 'Australia/Sydney',
  limits: { maxDailyHours: 12, maxMonthlyHours: 152, minRestHours: 10 },
  totals: {
    totalShifts: 3,
    assignedShifts: 2,
    unassignedShifts: 1,
    totalHours: 20,
    staffCount: 1,
  },
  violations: [],
  shifts: [
    {
      date: '2026-10-05',
      startTime: '06:00',
      endTime: '16:00',
      roleTag: 'employee',
      employeeName: 'Sara Kaur',
      hours: 10,
    },
    {
      date: '2026-10-06',
      startTime: '06:00',
      endTime: '16:00',
      roleTag: 'team_leader',
      employeeName: 'Sara Kaur',
      hours: 10,
    },
    {
      date: '2026-10-07',
      startTime: '06:00',
      endTime: '11:00',
      roleTag: 'employee',
      employeeName: null,
      hours: 5,
    },
  ],
  hoursByPerson: [{ employeeName: 'Sara Kaur', hours: 20, shifts: 2 }],
  ...over,
});

const lines = (csv: string): string[] => csv.trimEnd().split('\r\n');

describe('receiptsCsv', () => {
  it('writes the header and one row per shift, with the receipt context on each', () => {
    const rows = lines(receiptsCsv([receipt()]));
    expect(rows[0]).toBe(RECEIPT_CSV_HEADER.join(','));
    expect(rows).toHaveLength(4);
    // 10:15 UTC on 4 October is 21:15 in Sydney, on daylight saving.
    expect(rows[1]).toBe(
      '7,2026-10-04 21:15 GMT+11,Dana Owner,2026-10-05,2026-10-11,12,152,10,0,2026-10-05,06:00,16:00,Team member,Sara Kaur,10,20,,',
    );
    expect(rows[2]).toContain(',Team leader,Sara Kaur,10,20,,');
  });

  it('puts a shift that crosses midnight on the day it starts', () => {
    // The date comes from the shift's start, so the end time can be earlier on
    // the clock than the start. The column says so rather than "Shift date".
    const rows = lines(
      receiptsCsv([
        receipt({
          shifts: [
            {
              date: '2026-10-05',
              startTime: '22:00',
              endTime: '06:00',
              roleTag: 'employee',
              employeeName: 'Sara Kaur',
              hours: 8,
            },
          ],
          hoursByPerson: [{ employeeName: 'Sara Kaur', hours: 8, shifts: 1 }],
        }),
      ]),
    );
    const cells = rows[1].split(',');
    const column = (name: string): string | undefined =>
      cells[RECEIPT_CSV_HEADER.indexOf(name)];
    expect(RECEIPT_CSV_HEADER).not.toContain('Shift date');
    expect(column('Shift start date')).toBe('2026-10-05');
    expect(column('Start')).toBe('22:00');
    expect(column('End')).toBe('06:00');
    expect(column('Shift hours')).toBe('8');
  });

  it('writes an open shift as Open, with no staff hours', () => {
    const rows = lines(receiptsCsv([receipt()]));
    expect(rows[3]).toBe(
      '7,2026-10-04 21:15 GMT+11,Dana Owner,2026-10-05,2026-10-11,12,152,10,0,2026-10-07,06:00,11:00,Team member,Open,5,,,',
    );
  });

  it('puts the breaches that name a person on that person’s rows only', () => {
    const csv = receiptsCsv([
      receipt({
        violations: [
          {
            employeeId: 'p1',
            employeeName: 'Sara Kaur',
            rule: 'daily',
            detail: 'Sara is rostered 14h on 05/10.',
          },
          {
            employeeId: 'p1',
            employeeName: 'Sara Kaur',
            rule: 'rest',
            detail: 'Sara has 8h between shifts.',
          },
          {
            employeeId: 'p1',
            employeeName: 'Sara Kaur',
            rule: 'daily',
            detail: 'Sara is rostered 13h on 06/10.',
          },
        ],
      }),
    ]);
    const rows = lines(csv);
    // Three breaches in the receipt, repeated on every row. Sara's rows list
    // each distinct rule once and every detail.
    expect(rows[1]).toContain(',3,2026-10-05,');
    expect(rows[1]).toContain(',daily; rest,');
    expect(rows[1]).toContain(
      'Sara is rostered 14h on 05/10. | Sara has 8h between shifts. | Sara is rostered 13h on 06/10.',
    );
    // The open shift names nobody, so it carries no breach.
    expect(rows[3].endsWith('Open,5,,,')).toBe(true);
  });

  it('keeps the rows of several receipts in the order given', () => {
    const rows = lines(
      receiptsCsv([receipt({ id: 7 }), receipt({ id: 8, shifts: [] })]),
    );
    expect(rows.map((r) => r.split(',')[0])).toEqual([
      'Receipt ID',
      '7',
      '7',
      '7',
      '8',
    ]);
  });

  it('still lists a receipt that has no shifts, as one row', () => {
    const rows = lines(
      receiptsCsv([receipt({ shifts: [], hoursByPerson: [] })]),
    );
    expect(rows).toHaveLength(2);
    expect(rows[1]).toBe(
      '7,2026-10-04 21:15 GMT+11,Dana Owner,2026-10-05,2026-10-11,12,152,10,0,,,,,,,,,',
    );
  });

  it('writes a name that looks like a formula as text', () => {
    const rows = lines(
      receiptsCsv([
        receipt({
          publishedByName: '=CMD()',
          shifts: [
            {
              date: '2026-10-05',
              startTime: '06:00',
              endTime: '08:00',
              roleTag: 'employee',
              employeeName: '@Sara, Kaur',
              hours: 2,
            },
          ],
          hoursByPerson: [],
        }),
      ]),
    );
    expect(rows[1]).toContain(",'=CMD(),");
    expect(rows[1]).toContain(`,"'@Sara, Kaur",`);
  });

  it('has the same number of cells on every row', () => {
    const rows = lines(
      receiptsCsv([receipt(), receipt({ id: 9, shifts: [] })]),
    );
    const widths = new Set(
      rows.map((r) => r.replace(/"[^"]*"/g, 'x').split(',').length),
    );
    expect(widths.size).toBe(1);
    expect(Array.from(widths)[0]).toBe(RECEIPT_CSV_HEADER.length);
  });
});
