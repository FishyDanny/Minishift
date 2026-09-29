const mockGetNoticeRecipients = jest.fn();
const mockGetVenueName = jest.fn();

jest.mock('../../../src/data-access/roster-notice.repository', () => ({
  getNoticeRecipients: (...args: unknown[]) => mockGetNoticeRecipients(...args),
  getVenueName: (...args: unknown[]) => mockGetVenueName(...args),
}));

// The publish path's own reads and writes, so publish can run end to end.
const mockGetShiftsInRange = jest.fn();
const mockMarkRostersPublished = jest.fn();
jest.mock('../../../src/data-access/roster.repository', () => ({
  getShiftsInRange: (...args: unknown[]) => mockGetShiftsInRange(...args),
  markRostersPublished: (...args: unknown[]) =>
    mockMarkRostersPublished(...args),
}));
jest.mock('../../../src/data-access/roster-week.repository', () => ({
  attachLooseShifts: jest.fn(async () => 0),
  getCompanyRostersBetween: jest.fn(async () => [
    { id: 7, published_at: null },
  ]),
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
    timezone: 'Australia/Sydney',
  })),
}));
jest.mock('../../../src/data-access/publish-receipt.repository', () => ({
  insertReceipt: jest.fn(async () => 99),
  listReceipts: jest.fn(async () => []),
  getReceipt: jest.fn(async () => null),
}));

import {
  buildRosterNotices,
  dayLabel,
  RosterNoticeService,
} from '../../../src/services/roster-notice.service';
import { RosterPublishService } from '../../../src/services/roster-publish.service';
import {
  EmailService,
  MemoryTransport,
  type EmailTransport,
} from '../../../src/services/email.service';
import type { Shift } from '../../../../shared/types/shift.types';
import type { NoticeRecipient } from '../../../src/data-access/roster-notice.repository';

const shift = (id: string, start: string, end: string, who?: string): Shift =>
  ({
    id,
    employee_id: who ?? null,
    company_id: 'co-1',
    time_start: start,
    time_end: end,
    location: '',
    role_tag: 'employee',
    status: 'scheduled',
    created_at: start,
    is_trading: false,
  }) as unknown as Shift;

// Week of Mon 5 Oct 2026, Sydney (AEDT, +11).
const week: Shift[] = [
  shift('2', '2026-10-07T00:00:00.000Z', '2026-10-07T05:00:00.000Z', 'sara'),
  shift('1', '2026-10-04T19:00:00.000Z', '2026-10-05T00:00:00.000Z', 'sara'),
  shift('3', '2026-10-05T05:00:00.000Z', '2026-10-05T10:00:00.000Z', 'jordan'),
  shift('4', '2026-10-06T19:00:00.000Z', '2026-10-07T00:00:00.000Z'), // open
  shift('5', '2026-10-08T05:00:00.000Z', '2026-10-08T10:00:00.000Z', 'mia'),
];

const recipients: NoticeRecipient[] = [
  {
    id: 'sara',
    email: 'sara@laneway.test',
    first_name: 'Sara',
    is_sample: false,
  },
  {
    id: 'jordan',
    email: 'jordan@laneway.test',
    first_name: 'Jordan',
    is_sample: false,
  },
  {
    id: 'mia',
    email: 'mia.rossi.abcd@sample.minishift.invalid',
    first_name: 'Mia',
    is_sample: true,
  },
];

const weekStart = new Date('2026-10-04T13:00:00.000Z'); // Mon 5 Oct 00:00 AEDT

describe('dayLabel', () => {
  it('names the weekday of a venue-local date', () => {
    expect(dayLabel('2026-10-05')).toBe('Mon 5 Oct');
    expect(dayLabel('2026-12-27')).toBe('Sun 27 Dec');
  });
});

describe('buildRosterNotices', () => {
  const notices = buildRosterNotices({
    shifts: week,
    recipients,
    venueName: 'Laneway Coffee',
    timeZone: 'Australia/Sydney',
    weekStart,
    appUrl: 'http://localhost:5200',
  });

  it('writes one message per rostered person, skipping open shifts and sample staff', () => {
    expect(notices.map((n) => n.to).sort()).toEqual([
      'jordan@laneway.test',
      'sara@laneway.test',
    ]);
  });

  it('lists each person their own shifts in order, on the venue clock', () => {
    const sara = notices.find((n) => n.to === 'sara@laneway.test');
    expect(sara?.kind).toBe('roster_published');
    expect(sara?.subject).toBe(
      'Laneway Coffee: your shifts for the week of Mon 5 Oct',
    );
    const mon = sara?.text.indexOf('Mon 5 Oct  06:00 to 11:00') ?? -1;
    const wed = sara?.text.indexOf('Wed 7 Oct  11:00 to 16:00') ?? -1;
    expect(mon).toBeGreaterThan(-1);
    expect(wed).toBeGreaterThan(mon);
    expect(sara?.text).not.toContain('16:00 to 21:00');
  });
});

describe('RosterNoticeService.notifyPublished', () => {
  let outbox: MemoryTransport;
  let previous: EmailTransport | null;

  beforeEach(() => {
    jest.clearAllMocks();
    outbox = new MemoryTransport();
    previous = EmailService.useTransport(outbox);
    mockGetNoticeRecipients.mockResolvedValue(recipients);
    mockGetVenueName.mockResolvedValue('Laneway Coffee');
  });
  afterEach(() => {
    if (previous) EmailService.useTransport(previous);
  });

  it('hands one notice per person to the transport and says email is off', async () => {
    const summary = await RosterNoticeService.notifyPublished({
      companyId: 'co-1',
      shifts: week,
      timeZone: 'Australia/Sydney',
      weekStart,
    });
    expect(summary).toEqual({ staffNotified: 2, emailEnabled: false });
    expect(outbox.outbox).toHaveLength(2);
    expect(mockGetNoticeRecipients).toHaveBeenCalledWith(
      'co-1',
      expect.arrayContaining(['sara', 'jordan', 'mia']),
    );
  });

  it('reports zero instead of throwing when the lookup fails', async () => {
    mockGetNoticeRecipients.mockRejectedValue(new Error('db down'));
    await expect(
      RosterNoticeService.notifyPublished({
        companyId: 'co-1',
        shifts: week,
        timeZone: 'Australia/Sydney',
        weekStart,
      }),
    ).resolves.toEqual({ staffNotified: 0, emailEnabled: false });
  });

  it('runs as part of publishing, after the receipt is saved', async () => {
    mockGetShiftsInRange.mockResolvedValue(week);
    mockMarkRostersPublished.mockResolvedValue([7]);
    const result = await RosterPublishService.publish(
      'co-1',
      'owner-1',
      weekStart.toISOString(),
    );
    expect(result.receiptId).toBe(99);
    expect(result.notices).toEqual({ staffNotified: 2, emailEnabled: false });
    expect(outbox.outbox.map((m) => m.to).sort()).toEqual([
      'jordan@laneway.test',
      'sara@laneway.test',
    ]);
  });

  it('still publishes when the notices fail', async () => {
    mockGetShiftsInRange.mockResolvedValue(week);
    mockMarkRostersPublished.mockResolvedValue([7]);
    mockGetVenueName.mockRejectedValue(new Error('db down'));
    const result = await RosterPublishService.publish(
      'co-1',
      'owner-1',
      weekStart.toISOString(),
    );
    expect(result.rosterIds).toEqual([7]);
    expect(result.notices.staffNotified).toBe(0);
  });
});
