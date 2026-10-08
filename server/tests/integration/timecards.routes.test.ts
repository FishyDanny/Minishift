import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/error.middleware';
import { Role, type Employee } from '../../../shared/types/user.types';

/**
 * The timecard routes (#9): session auth only, the actor built from the
 * session, no time taken from a request, and the CSV sent as a no-store
 * attachment. Auth and the service are faked.
 */

const person = (id: string, role: Role): Employee => ({
  id,
  company_id: 'co-1',
  role,
  first_name: 'Test',
  last_name: id,
  employment_type: 'casual',
  created_at: '2026-09-01T00:00:00.000Z',
});
const people: Record<string, Employee> = {
  staff: person('staff', Role.Employee),
  manager: person('manager', Role.Manager),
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

const svc = {
  myOpenCard: jest.fn(async (..._a: unknown[]) => null),
  listMine: jest.fn(async (..._a: unknown[]) => []),
  clockIn: jest.fn(async (..._a: unknown[]) => ({ id: 't' })),
  clockOut: jest.fn(async (..._a: unknown[]) => ({ id: 't' })),
  listForManager: jest.fn(async (..._a: unknown[]) => []),
  exportCsv: jest.fn(async (..._a: unknown[]) => ({
    csv: 'Employee\r\n',
    rowCount: 0,
    filename: 'timecards-a-to-b.csv',
  })),
  approve: jest.fn(async (..._a: unknown[]) => ({ id: 't' })),
};
jest.mock('../../src/services/timecard.service', () => ({
  TimecardService: {
    myOpenCard: (...a: unknown[]) => svc.myOpenCard(...a),
    listMine: (...a: unknown[]) => svc.listMine(...a),
    clockIn: (...a: unknown[]) => svc.clockIn(...a),
    clockOut: (...a: unknown[]) => svc.clockOut(...a),
    listForManager: (...a: unknown[]) => svc.listForManager(...a),
    exportCsv: (...a: unknown[]) => svc.exportCsv(...a),
    approve: (...a: unknown[]) => svc.approve(...a),
  },
}));

import timecardRoutes from '../../src/routes/timecards.routes';

const app = express();
app.use(express.json());
app.use('/timecards', timecardRoutes);
app.use(errorHandler);
const as = (who: string) => ({ 'x-test-user': who });

describe('timecard routes', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lets any signed-in person clock in and out, as themselves', async () => {
    expect(
      (await request(app).post('/timecards/clock-in').set(as('staff'))).status,
    ).toBe(201);
    expect(
      (
        await request(app)
          .post('/timecards/clock-out')
          .set(as('staff'))
          .send({ note: 'done' })
      ).status,
    ).toBe(200);
    expect(svc.clockIn.mock.calls[0]).toEqual([
      expect.objectContaining({ id: 'staff', companyId: 'co-1' }),
    ]);
  });

  it('takes no time from the request: a time in the body is ignored', async () => {
    await request(app)
      .post('/timecards/clock-in')
      .set(as('staff'))
      .send({ clockInAt: '2020-01-01T00:00:00Z', employeeId: 'someone-else' });
    expect(svc.clockIn.mock.calls[0]).toHaveLength(1);
    expect(svc.clockIn.mock.calls[0][0]).toMatchObject({ id: 'staff' });
  });

  it('is for signed-in people with a session only, not API keys', async () => {
    expect((await request(app).post('/timecards/clock-in')).status).toBe(401);
    expect(
      (
        await request(app)
          .post('/timecards/clock-in')
          .set('Authorization', 'Bearer msk_abc')
      ).status,
    ).toBe(401);
  });

  it('hands the role to the service, which decides who may list, approve and export', async () => {
    await request(app).get('/timecards').set(as('manager'));
    expect(svc.listForManager.mock.calls[0][0]).toMatchObject({
      id: 'manager',
      role: 'manager',
    });
    await request(app)
      .post('/timecards/11111111-1111-4111-8111-111111111111/approve')
      .set(as('manager'))
      .send({ reason: 'ok' });
    expect(svc.approve).toHaveBeenCalled();
  });

  it('sends the payroll CSV as a no-store attachment, previewing on GET and committing on POST', async () => {
    const res = await request(app)
      .get('/timecards/export?from=2026-10-05&to=2026-10-11')
      .set(as('manager'));
    expect(res.headers['content-type']).toMatch(/^text\/csv/);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(svc.exportCsv.mock.calls[0]).toEqual([
      expect.anything(),
      expect.anything(),
      false,
    ]);
    await request(app)
      .post('/timecards/export')
      .set(as('manager'))
      .send({ from: '2026-10-05', to: '2026-10-11' });
    expect(svc.exportCsv.mock.calls[1][2]).toBe(true);
  });
});
