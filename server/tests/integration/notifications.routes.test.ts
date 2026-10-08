import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/error.middleware';
import { Role, type Employee } from '../../../shared/types/user.types';

/**
 * The notification routes (#2): every role reads its own and nobody reads
 * anyone else's. Auth and the repository are faked.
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
  sara: person('sara', 'co-1', Role.Employee),
  manager: person('manager', 'co-1', Role.Manager),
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

const repo = {
  listForRecipient: jest.fn(),
  countUnread: jest.fn(),
  markRead: jest.fn(),
  markAllRead: jest.fn(),
};
jest.mock('../../src/data-access/notification.repository', () => ({
  listForRecipient: (...a: unknown[]) => repo.listForRecipient(...a),
  countUnread: (...a: unknown[]) => repo.countUnread(...a),
  markRead: (...a: unknown[]) => repo.markRead(...a),
  markAllRead: (...a: unknown[]) => repo.markAllRead(...a),
}));

import notificationRoutes from '../../src/routes/notifications.routes';

const app = express();
app.use(express.json());
app.use('/notifications', notificationRoutes);
app.use(errorHandler);

const as = (who: string) => ({ 'x-test-user': who });
const ID = '11111111-1111-4111-8111-111111111111';

describe('notification routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    repo.listForRecipient.mockResolvedValue([]);
    repo.countUnread.mockResolvedValue(3);
  });

  it('gives every role its own notifications, scoped by the session', async () => {
    for (const who of ['sara', 'manager']) {
      const res = await request(app).get('/notifications').set(as(who));
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        notifications: [],
        unread: 3,
        nextBefore: null,
      });
    }
    expect(repo.listForRecipient.mock.calls.map((c) => [c[0], c[1]])).toEqual([
      ['co-1', 'sara'],
      ['co-1', 'manager'],
    ]);
  });

  it('ignores a recipient named in the query', async () => {
    await request(app)
      .get('/notifications?recipientId=manager&userId=manager')
      .set(as('sara'));
    expect(repo.listForRecipient.mock.calls[0][1]).toBe('sara');
  });

  it('answers the cheap unread count the bell polls', async () => {
    const res = await request(app)
      .get('/notifications/unread-count')
      .set(as('sara'));
    expect(res.body.data).toEqual({ unread: 3 });
    expect(repo.listForRecipient).not.toHaveBeenCalled();
  });

  it('refuses someone who is not signed in', async () => {
    for (const path of ['/notifications', '/notifications/unread-count']) {
      expect((await request(app).get(path)).status).toBe(401);
    }
    expect((await request(app).post('/notifications/read-all')).status).toBe(
      401,
    );
  });

  it('validates the page size and the marker', async () => {
    expect(
      (await request(app).get('/notifications?limit=0').set(as('sara'))).status,
    ).toBe(400);
    expect(
      (await request(app).get('/notifications?limit=51').set(as('sara')))
        .status,
    ).toBe(400);
    expect(
      (await request(app).get('/notifications?before=soon').set(as('sara')))
        .status,
    ).toBe(400);
  });

  it('marks one of the person’s own read, and 404s on one that is not theirs', async () => {
    repo.markRead.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect(
      (await request(app).post(`/notifications/${ID}/read`).set(as('sara')))
        .status,
    ).toBe(200);
    expect(repo.markRead).toHaveBeenCalledWith('co-1', 'sara', ID);
    expect(
      (await request(app).post(`/notifications/${ID}/read`).set(as('sara')))
        .status,
    ).toBe(404);
    expect(
      (await request(app).post('/notifications/nope/read').set(as('sara')))
        .status,
    ).toBe(404);
  });

  it('marks all of the person’s own read', async () => {
    repo.markAllRead.mockResolvedValue(4);
    const res = await request(app)
      .post('/notifications/read-all')
      .set(as('sara'));
    expect(res.body.data).toEqual({ marked: 4 });
    expect(repo.markAllRead).toHaveBeenCalledWith('co-1', 'sara');
  });
});
