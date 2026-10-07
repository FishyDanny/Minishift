import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/error.middleware';
import { Role, type Employee } from '../../../shared/types/user.types';
import type { PublishReceipt } from '../../../shared/types/receipt.types';
import { MAX_EXPORT_RECEIPTS } from '../../src/services/publish-receipt.service';
import { logger } from '../../src/utils/logger';

/**
 * GET /roster-week/receipts/export through the real router: who may call it,
 * what it refuses, and the download headers. Auth and the repository are
 * faked, so nothing here needs a database.
 */

const person = (id: string, companyId: string, role: Role): Employee => ({
  id,
  company_id: companyId,
  role,
  first_name: 'Test',
  last_name: id,
  employment_type: 'casual',
  created_at: '2026-09-01T00:00:00.000Z',
});

const people: Record<string, Employee> = {
  owner: person('owner', 'co-1', Role.Admin),
  manager: person('manager', 'co-1', Role.Manager),
  otherManager: person('otherManager', 'co-2', Role.Manager),
  lead: person('lead', 'co-1', Role.TeamLeader),
  staff: person('staff', 'co-1', Role.Employee),
};

jest.mock('../../src/middleware/auth.middleware', () => ({
  requireAuth: (req: Request, res: Response, next: NextFunction) => {
    const who = req.headers['x-test-user'];
    const user = typeof who === 'string' ? people[who] : undefined;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    (req as Request & { user?: Employee }).user = user;
    next();
  },
}));

const receipt = (id: number): PublishReceipt => ({
  id,
  publishedAt: '2026-10-04T10:15:00.000Z',
  publishedByName: 'Dana Owner',
  weekStart: '2026-10-05',
  weekEnd: '2026-10-11',
  timezone: 'Australia/Sydney',
  limits: { maxDailyHours: 12, maxMonthlyHours: 152, minRestHours: 10 },
  totals: {
    totalShifts: 1,
    assignedShifts: 1,
    unassignedShifts: 0,
    totalHours: 8,
    staffCount: 1,
  },
  violations: [],
  shifts: [
    {
      date: '2026-10-05',
      startTime: '06:00',
      endTime: '14:00',
      roleTag: 'employee',
      employeeName: 'Sara Kaur',
      hours: 8,
    },
  ],
  hoursByPerson: [{ employeeName: 'Sara Kaur', hours: 8, shifts: 1 }],
});

const mockListReceiptsForExport = jest.fn();
jest.mock('../../src/data-access/publish-receipt.repository', () => ({
  insertReceipt: jest.fn(),
  listReceipts: jest.fn(),
  getReceipt: jest.fn(),
  listReceiptsForExport: (...args: unknown[]) =>
    mockListReceiptsForExport(...args),
}));

import rosterWeekRoutes from '../../src/routes/roster-week.routes';

const app = express();
app.use(express.json());
app.use('/roster-week', rosterWeekRoutes);
app.use(errorHandler);

const get = (who: string, query: string) =>
  request(app)
    .get(`/roster-week/receipts/export${query}`)
    .set('x-test-user', who);

describe('GET /roster-week/receipts/export', () => {
  beforeEach(() => {
    mockListReceiptsForExport.mockReset();
    mockListReceiptsForExport.mockResolvedValue([receipt(7)]);
  });

  it('sends managers a CSV download that is never cached', async () => {
    const res = await get('manager', '?from=2026-10-05&to=2026-10-11');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^text\/csv; charset=utf-8/);
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="publish-receipts-2026-10-05-to-2026-10-11.csv"',
    );
    expect(res.headers['cache-control']).toBe('no-store');
    // The byte-order mark, then the header and one row for the one shift.
    expect(res.text.charCodeAt(0)).toBe(0xfeff);
    const lines = res.text.slice(1).trimEnd().split('\r\n');
    expect(lines[0]).toMatch(/^Receipt ID,Published at,/);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain(',Sara Kaur,8,8,');
  });

  it('lets the owner export too', async () => {
    const res = await get('owner', '?from=2026-10-05&to=2026-10-11');
    expect(res.status).toBe(200);
  });

  it('refuses team leaders and staff, who can read a receipt but not export them', async () => {
    expect((await get('lead', '?from=2026-10-05&to=2026-10-11')).status).toBe(
      403,
    );
    expect((await get('staff', '?from=2026-10-05&to=2026-10-11')).status).toBe(
      403,
    );
    expect(mockListReceiptsForExport).not.toHaveBeenCalled();
  });

  it('refuses someone who is not signed in', async () => {
    const res = await request(app).get(
      '/roster-week/receipts/export?from=2026-10-05&to=2026-10-11',
    );
    expect(res.status).toBe(401);
  });

  it('reads the company from the session, whatever the query says', async () => {
    await get(
      'manager',
      '?from=2026-10-05&to=2026-10-11&companyId=some-other-company',
    );
    expect(mockListReceiptsForExport).toHaveBeenCalledWith(
      'co-1',
      '2026-10-05',
      '2026-10-11',
      MAX_EXPORT_RECEIPTS + 1,
    );
  });

  it("asks for the signed-in manager's own company, not one named in the query", async () => {
    // A manager of co-2 asks, even naming co-1 in the query. The repository
    // must only ever be asked for co-2, and never for co-1.
    const res = await get(
      'otherManager',
      '?from=2026-10-05&to=2026-10-11&companyId=co-1',
    );
    expect(res.status).toBe(200);
    expect(mockListReceiptsForExport).toHaveBeenCalledTimes(1);
    expect(mockListReceiptsForExport.mock.calls[0][0]).toBe('co-2');
    expect(
      mockListReceiptsForExport.mock.calls.some((call) => call[0] === 'co-1'),
    ).toBe(false);
  });

  it('treats a missing to as the same week as from', async () => {
    const res = await get('manager', '?from=2026-10-05');
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toContain(
      'publish-receipts-2026-10-05-to-2026-10-05.csv',
    );
  });

  describe('dates with whitespace around them', () => {
    // The date parser trims before it matches, so a padded date is a valid
    // date. Everything after it must use the trimmed value, or the padding
    // slips past the range checks and into the query and the header.
    it('uses the trimmed dates for the query and the filename', async () => {
      const res = await get('manager', '?from=%202026-10-05&to=2026-10-11%20');
      expect(res.status).toBe(200);
      expect(mockListReceiptsForExport).toHaveBeenCalledWith(
        'co-1',
        '2026-10-05',
        '2026-10-11',
        MAX_EXPORT_RECEIPTS + 1,
      );
      expect(res.headers['content-disposition']).toBe(
        'attachment; filename="publish-receipts-2026-10-05-to-2026-10-11.csv"',
      );
    });

    it('trims a trailing line break instead of failing on the header', async () => {
      const res = await get(
        'manager',
        '?from=2026-10-05%0D%0A&to=2026-10-11%0D%0A',
      );
      expect(res.status).toBe(200);
      expect(mockListReceiptsForExport).toHaveBeenCalledWith(
        'co-1',
        '2026-10-05',
        '2026-10-11',
        MAX_EXPORT_RECEIPTS + 1,
      );
      expect(res.headers['content-disposition']).not.toMatch(/[\r\n]/);
      expect(res.headers['content-disposition']).toBe(
        'attachment; filename="publish-receipts-2026-10-05-to-2026-10-11.csv"',
      );
    });

    it('logs the trimmed dates and the count, never the raw text', async () => {
      const infoSpy = jest
        .spyOn(logger, 'info')
        .mockImplementation(() => undefined);
      try {
        await get('manager', '?from=%202026-10-05%0D%0A&to=2026-10-11%20');
        expect(infoSpy).toHaveBeenCalledWith(
          {
            companyId: 'co-1',
            userId: 'manager',
            from: '2026-10-05',
            to: '2026-10-11',
            receiptCount: 1,
          },
          'publish receipts exported as csv',
        );
      } finally {
        infoSpy.mockRestore();
      }
    });

    it('still applies the 366 day cap to padded dates', async () => {
      const res = await get('manager', '?from=%202020-01-01&to=%202099-12-31');
      expect(res.status).toBe(400);
      expect(mockListReceiptsForExport).not.toHaveBeenCalled();
    });

    it('still refuses a padded range that runs backwards', async () => {
      const res = await get('manager', '?from=%202026-10-11&to=2026-10-05');
      expect(res.status).toBe(400);
      expect(mockListReceiptsForExport).not.toHaveBeenCalled();
    });

    it('trims a missing to that falls back to a padded from', async () => {
      const res = await get('manager', '?from=%202026-10-05%0D%0A');
      expect(res.status).toBe(200);
      expect(mockListReceiptsForExport).toHaveBeenCalledWith(
        'co-1',
        '2026-10-05',
        '2026-10-05',
        MAX_EXPORT_RECEIPTS + 1,
      );
    });
  });

  it.each([
    ['no dates', ''],
    ['a date that is not real', '?from=2026-02-30&to=2026-03-01'],
    ['a range that runs backwards', '?from=2026-10-11&to=2026-10-05'],
    ['more than a year', '?from=2025-01-01&to=2026-10-11'],
  ])('answers 400 for %s', async (_label, query) => {
    const res = await get('manager', query);
    expect(res.status).toBe(400);
    expect(mockListReceiptsForExport).not.toHaveBeenCalled();
  });

  it('answers 400 rather than build a file past the receipt cap', async () => {
    mockListReceiptsForExport.mockResolvedValue(
      Array.from({ length: MAX_EXPORT_RECEIPTS + 1 }, (_v, i) =>
        receipt(i + 1),
      ),
    );
    const res = await get('manager', '?from=2026-01-05&to=2026-10-11');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/choose fewer weeks/);
  });

  it('is not mistaken for a receipt id', async () => {
    // /receipts/:id answers "Invalid receipt id" for anything not a number.
    const res = await get('manager', '?from=2026-10-05&to=2026-10-11');
    expect(res.text).not.toMatch(/Invalid receipt id/);
  });
});
