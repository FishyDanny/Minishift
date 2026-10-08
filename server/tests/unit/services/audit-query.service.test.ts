const mockList = jest.fn();
jest.mock('../../../src/data-access/audit.repository', () => ({
  listAuditEvents: (...a: unknown[]) => mockList(...a),
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({ timezone: 'Australia/Sydney' })),
}));

import {
  AuditQueryService,
  MAX_EXPORT_ROWS,
  encodeCursor,
  parseAuditQuery,
} from '../../../src/services/audit-query.service';
import type { AuditEvent } from '../../../../shared/types/audit.types';

const SYD = 'Australia/Sydney';

const event = (over: Partial<AuditEvent> = {}): AuditEvent => ({
  id: 1,
  occurredAt: '2026-10-04T10:15:00.000Z',
  type: 'shift.assigned',
  actorKind: 'user',
  actorId: 'mgr-1',
  actorLabel: 'Dana Owner',
  subjectEmployeeId: 'emp-1',
  subjectLabel: 'Sara Kaur',
  shiftId: 41,
  rosterId: null,
  tradeId: null,
  detail: { fromLabel: null, toLabel: 'Sara Kaur' },
  ...over,
});

describe('parseAuditQuery', () => {
  it('reads dates as the venue’s days, with the end of the range exclusive', () => {
    const { filter } = parseAuditQuery(
      { from: '2026-10-05', to: '2026-10-05' },
      SYD,
    );
    // Monday 5 October 2026 in Sydney (UTC+11) runs 13:00Z to 13:00Z.
    expect(filter.from).toBe('2026-10-04T13:00:00.000Z');
    expect(filter.to).toBe('2026-10-05T13:00:00.000Z');
  });

  it('takes a list of event types and refuses an unknown one', () => {
    expect(
      parseAuditQuery({ type: 'shift.assigned,bid.placed' }, SYD).filter.types,
    ).toEqual(['shift.assigned', 'bid.placed']);
    expect(() => parseAuditQuery({ type: 'shift.exploded' }, SYD)).toThrow(
      /Unknown event type/,
    );
  });

  it('validates the person, the shift and the limit', () => {
    expect(() => parseAuditQuery({ employeeId: 'not-a-uuid' }, SYD)).toThrow(
      /employeeId/,
    );
    expect(() => parseAuditQuery({ shiftId: '-4' }, SYD)).toThrow(/shiftId/);
    expect(() => parseAuditQuery({ limit: '101' }, SYD)).toThrow(/limit/);
    expect(parseAuditQuery({ limit: '25' }, SYD).limit).toBe(25);
    expect(parseAuditQuery({}, SYD).limit).toBe(50);
  });

  it('refuses a date that is not a date, and a cursor that is not ours', () => {
    expect(() => parseAuditQuery({ from: '2026-02-30' }, SYD)).toThrow(/Dates/);
    expect(() => parseAuditQuery({ cursor: 'garbage' }, SYD)).toThrow(
      /page marker/,
    );
  });

  it('round-trips a cursor', () => {
    const cursor = encodeCursor({
      occurredAt: '2026-10-04T10:15:00.000Z',
      id: 9,
    });
    expect(parseAuditQuery({ cursor }, SYD).cursor).toEqual({
      occurredAt: '2026-10-04T10:15:00.000Z',
      id: 9,
    });
  });
});

describe('AuditQueryService.list', () => {
  beforeEach(() => mockList.mockReset());

  it('asks for one row more than the page, to know whether there is another', async () => {
    mockList.mockResolvedValue([
      event({ id: 3 }),
      event({ id: 2 }),
      event({ id: 1 }),
    ]);
    const page = await AuditQueryService.list('co-1', { limit: '2' });
    expect(mockList.mock.calls[0][3]).toBe(3);
    expect(page.events.map((e) => e.id)).toEqual([3, 2]);
    expect(page.nextCursor).not.toBeNull();
    // The cursor points at the last row shown.
    expect(
      parseAuditQuery({ cursor: page.nextCursor as string }, SYD).cursor?.id,
    ).toBe(2);
  });

  it('has no next page when the rows fit', async () => {
    mockList.mockResolvedValue([event()]);
    expect((await AuditQueryService.list('co-1', {})).nextCursor).toBeNull();
  });

  it('is scoped to the company it is given', async () => {
    mockList.mockResolvedValue([]);
    await AuditQueryService.list('co-1', {});
    expect(mockList.mock.calls[0][0]).toBe('co-1');
  });
});

describe('AuditQueryService.exportCsv', () => {
  beforeEach(() => mockList.mockReset());

  it('writes venue-local times and the same wording as the page', async () => {
    mockList.mockResolvedValue([event()]);
    const { csv, rowCount } = await AuditQueryService.exportCsv('co-1', {});
    const lines = csv.trimEnd().split('\r\n');
    expect(rowCount).toBe(1);
    expect(lines[0]).toBe(
      'Event ID,When,Event,Done by,Done by (kind),Staff member,Shift ID,What happened',
    );
    expect(lines[1]).toBe(
      '1,2026-10-04 21:15 GMT+11,Shift assigned,Dana Owner,user,Sara Kaur,41,Sara Kaur now has the shift (was open)',
    );
  });

  it('writes a name that looks like a formula as text', async () => {
    mockList.mockResolvedValue([event({ actorLabel: '=HYPERLINK("x")' })]);
    const { csv } = await AuditQueryService.exportCsv('co-1', {});
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it('refuses to build more than the cap, asking the database for one more', async () => {
    mockList.mockResolvedValue(
      Array.from({ length: MAX_EXPORT_ROWS + 1 }, (_v, i) =>
        event({ id: i + 1 }),
      ),
    );
    await expect(AuditQueryService.exportCsv('co-1', {})).rejects.toThrow(
      /narrow the dates/,
    );
    expect(mockList.mock.calls[0][3]).toBe(MAX_EXPORT_ROWS + 1);
  });
});
