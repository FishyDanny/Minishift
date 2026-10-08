/**
 * The audit events recorded by the services outside ShiftService (#4): bids,
 * a published week and a shift made on the roster page. AuditService.record
 * is spied on; its own behaviour is tested in audit.service.test.ts.
 */
const mockFetchShift = jest.fn();
jest.mock('../../../src/data-access/shift.repository', () => ({
  getShiftById: (...a: unknown[]) => mockFetchShift(...a),
  getShiftsByEmployee: jest.fn(async () => []),
}));
jest.mock('../../../src/data-access/bid.repository', () => ({
  insertBidIfNotExists: jest.fn(),
  deleteBid: jest.fn(async () => undefined),
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
    timezone: 'Australia/Sydney',
  })),
}));
jest.mock('../../../src/data-access/roster-week.repository', () => ({
  insertShiftInRoster: jest.fn(async () => ({ id: 101, rosterId: 7 })),
}));

import { BidService } from '../../../src/services/bid.service';
import { RosterWeekService } from '../../../src/services/roster-week.service';
import { AuditService } from '../../../src/services/audit.service';
import { insertBidIfNotExists } from '../../../src/data-access/bid.repository';
import { userActor } from '../../../src/utils/audit-actor';

const record = jest.spyOn(AuditService, 'record');
const created = insertBidIfNotExists as jest.Mock;

describe('bids', () => {
  beforeEach(() => {
    record.mockClear().mockResolvedValue(undefined);
    mockFetchShift.mockResolvedValue({
      id: '5',
      company_id: 'co-1',
      employee_id: null,
      role_tag: 'employee',
      time_start: new Date('2026-10-05T20:00:00Z'),
      time_end: new Date('2026-10-06T04:00:00Z'),
    });
  });

  it('records a bid that was placed, naming the bidder', async () => {
    created.mockResolvedValue({ created: true });
    await BidService.placeBid(
      'co-1',
      5,
      'emp-1',
      'employee',
      userActor('emp-1'),
    );
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId: 'co-1',
        type: 'bid.placed',
        shiftId: 5,
        subjectEmployeeId: 'emp-1',
      }),
    );
  });

  it('records nothing for a bid that already existed', async () => {
    created.mockResolvedValue({ created: false });
    await BidService.placeBid('co-1', 5, 'emp-1', 'employee');
    expect(record).not.toHaveBeenCalled();
  });

  it('records each bid in a bulk request that succeeded, and only those', async () => {
    created.mockResolvedValueOnce({ created: true });
    created.mockResolvedValueOnce({ created: true });
    mockFetchShift
      .mockResolvedValueOnce({
        id: '5',
        company_id: 'co-1',
        employee_id: null,
        role_tag: 'employee',
        time_start: new Date('2026-10-05T20:00:00Z'),
        time_end: new Date('2026-10-06T04:00:00Z'),
      })
      .mockResolvedValueOnce({
        id: '6',
        company_id: 'co-1',
        employee_id: 'taken',
        role_tag: 'employee',
        time_start: new Date('2026-10-07T20:00:00Z'),
        time_end: new Date('2026-10-08T04:00:00Z'),
      });
    const results = await BidService.placeBulkBids(
      'co-1',
      [5, 6],
      'emp-1',
      'employee',
      userActor('emp-1'),
    );
    expect(results.map((r) => r.success)).toEqual([true, false]);
    expect(record).toHaveBeenCalledTimes(1);
  });

  it('records a withdrawn bid when the caller supplies the company and actor', async () => {
    await BidService.withdrawBid(5, 'emp-1', {
      companyId: 'co-1',
      actor: userActor('emp-1'),
    });
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'bid.withdrawn', shiftId: 5 }),
    );
  });
});

describe('a shift made on the roster page', () => {
  it('is recorded as created by the person who made it', async () => {
    record.mockClear().mockResolvedValue(undefined);
    await RosterWeekService.createShift('co-1', 'mgr-1', {
      date: '2026-10-05',
      startTime: '06:00',
      endTime: '14:00',
      roleTag: 'employee',
    });
    const event = record.mock.calls[0][0];
    expect(event).toMatchObject({
      companyId: 'co-1',
      type: 'shift.created',
      shiftId: 101,
      rosterId: 7,
      actor: { kind: 'user', profileId: 'mgr-1' },
    });
    // 06:00 Sydney on 5 October is 19:00 UTC on the 4th (daylight saving).
    expect(event.detail).toMatchObject({ start: '2026-10-04T19:00:00.000Z' });
  });
});
