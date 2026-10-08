import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/error.middleware';
import { Role, type Employee } from '../../../shared/types/user.types';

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

const mockShifts = jest.fn();
jest.mock('../../src/data-access/analytics.repository', () => ({
  getShiftsForAnalytics: (...a: unknown[]) => mockShifts(...a),
  getReceiptViolations: jest.fn(async () => []),
  getActivityCounts: jest.fn(async () => ({
    tradesRequested: 0,
    tradesApproved: 0,
    tradesRejected: 0,
    bidsPlaced: 0,
  })),
}));
jest.mock('../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    timezone: 'Australia/Sydney',
    maxMonthlyHours: 152,
  })),
}));

import analyticsRoutes from '../../src/routes/analytics.routes';

const app = express();
app.use('/analytics', analyticsRoutes);
app.use(errorHandler);

const get = (who: string, query = '') =>
  request(app).get(`/analytics/overview${query}`).set('x-test-user', who);

describe('GET /analytics/overview', () => {
  beforeEach(() => {
    mockShifts.mockReset();
    mockShifts.mockResolvedValue([]);
  });

  it('shows managers and the owner the overview', async () => {
    for (const who of ['manager', 'owner']) {
      const res = await get(who, '?weeks=4');
      expect(res.status).toBe(200);
      expect(res.body.data.weekly).toHaveLength(4);
      expect(res.body.data.totals.fillRate).toBe(0);
    }
  });

  it('refuses team leaders, staff and anyone not signed in: it shows everyone’s hours', async () => {
    expect((await get('lead')).status).toBe(403);
    expect((await get('staff')).status).toBe(403);
    expect((await request(app).get('/analytics/overview')).status).toBe(401);
    expect(mockShifts).not.toHaveBeenCalled();
  });

  it('reads the company from the session, whatever the query says', async () => {
    await get('manager', '?companyId=other');
    expect(mockShifts.mock.calls[0][0]).toBe('co-1');
  });

  it('answers 400 for a range that is not offered', async () => {
    expect((await get('manager', '?weeks=7')).status).toBe(400);
  });

  it('has no cost in the response', async () => {
    const res = await get('manager');
    expect(JSON.stringify(res.body)).not.toMatch(/cost|wage|dollar/i);
  });
});
