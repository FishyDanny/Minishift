import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/error.middleware';
import { Role, type Employee } from '../../../shared/types/user.types';
import type { AuditEvent } from '../../../shared/types/audit.types';

/**
 * The audit routes (#4): who may read the trail, what they may ask for, and
 * that there is no way to write to it over HTTP. Auth and the repository are
 * faked.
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

const mockList = jest.fn();
jest.mock('../../src/data-access/audit.repository', () => ({
  listAuditEvents: (...a: unknown[]) => mockList(...a),
}));
jest.mock('../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({ timezone: 'Australia/Sydney' })),
}));

import auditRoutes from '../../src/routes/audit.routes';

const app = express();
app.use(express.json());
app.use('/audit', auditRoutes);
app.use(errorHandler);

const event = (id: number): AuditEvent => ({
  id,
  occurredAt: '2026-10-04T10:15:00.000Z',
  type: 'shift.deleted',
  actorKind: 'user',
  actorId: 'manager',
  actorLabel: 'Dana Owner',
  subjectEmployeeId: null,
  subjectLabel: null,
  shiftId: 41,
  rosterId: null,
  tradeId: null,
  detail: {
    start: '2026-10-04T19:00:00.000Z',
    end: '2026-10-05T03:00:00.000Z',
    employeeId: null,
  },
});

const get = (who: string, path: string) =>
  request(app).get(`/audit${path}`).set('x-test-user', who);

describe('audit routes', () => {
  beforeEach(() => {
    mockList.mockReset();
    mockList.mockResolvedValue([event(2), event(1)]);
  });

  it('shows managers and the owner the trail, newest first', async () => {
    for (const who of ['manager', 'owner']) {
      const res = await get(who, '/shift-events');
      expect(res.status).toBe(200);
      expect(res.body.data.events.map((e: AuditEvent) => e.id)).toEqual([2, 1]);
      expect(res.body.data.nextCursor).toBeNull();
    }
  });

  it('refuses team leaders, staff and anyone not signed in', async () => {
    expect((await get('lead', '/shift-events')).status).toBe(403);
    expect((await get('staff', '/shift-events')).status).toBe(403);
    expect((await get('lead', '/shift-events/export')).status).toBe(403);
    expect((await request(app).get('/audit/shift-events')).status).toBe(401);
    expect(mockList).not.toHaveBeenCalled();
  });

  it('reads the company from the session, whatever the query says', async () => {
    await get('manager', '/shift-events?companyId=other-company');
    expect(mockList.mock.calls[0][0]).toBe('co-1');
  });

  it('answers 400 for a filter it does not understand', async () => {
    expect((await get('manager', '/shift-events?type=nope')).status).toBe(400);
    expect((await get('manager', '/shift-events?limit=0')).status).toBe(400);
    expect((await get('manager', '/shift-events?from=soon')).status).toBe(400);
  });

  it('sends a CSV that is never cached', async () => {
    const res = await get('manager', '/shift-events/export');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^text\/csv; charset=utf-8/);
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="shift-audit-trail.csv"',
    );
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.text.charCodeAt(0)).toBe(0xfeff);
    expect(res.text.slice(1).startsWith('Event ID,When,Event,')).toBe(true);
  });

  it('offers no way to add, change or remove an event', async () => {
    for (const method of ['post', 'put', 'patch', 'delete'] as const) {
      const res = await request(app)
        [method]('/audit/shift-events')
        .set('x-test-user', 'owner');
      expect(res.status).toBe(404);
    }
  });
});
