import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/error.middleware';
import { Role, type Employee } from '../../../shared/types/user.types';

/**
 * The calendar feed (#5) through the real router, service and ICS builder,
 * with an in-memory stand-in for the repository: making a feed, reading it as
 * a calendar app would (no session), replacing it, and ending it.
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
  ann: person('ann', 'co-1', Role.Employee),
  ben: person('ben', 'co-1', Role.Employee),
  manager: person('manager', 'co-1', Role.Manager),
  carl: person('carl', 'co-2', Role.Employee),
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

interface FakeToken {
  tokenId: string;
  companyId: string;
  profileId: string;
  revoked: boolean;
}
const tokens = new Map<string, FakeToken>();
const shiftsBy = new Map<string, unknown[]>();

jest.mock('../../src/data-access/calendar-feed.repository', () => ({
  findLiveTokenByHash: jest.fn(async (hash: string) => {
    const t = tokens.get(hash);
    return t && !t.revoked ? t : null;
  }),
  getLiveFeed: jest.fn(async (companyId: string, profileId: string) => {
    const live = Array.from(tokens.values()).find(
      (t) =>
        t.companyId === companyId && t.profileId === profileId && !t.revoked,
    );
    return live
      ? { createdAt: new Date('2026-10-05T00:00:00.000Z'), lastUsedAt: null }
      : null;
  }),
  replaceFeed: jest.fn(
    async (companyId: string, profileId: string, hash: string) => {
      for (const t of tokens.values()) {
        if (t.companyId === companyId && t.profileId === profileId) {
          t.revoked = true;
        }
      }
      tokens.set(hash, {
        tokenId: `t-${tokens.size + 1}`,
        companyId,
        profileId,
        revoked: false,
      });
      return new Date('2026-10-05T00:00:00.000Z');
    },
  ),
  revokeFeed: jest.fn(async (companyId: string, profileId: string) => {
    let any = false;
    for (const t of tokens.values()) {
      if (
        t.companyId === companyId &&
        t.profileId === profileId &&
        !t.revoked
      ) {
        t.revoked = true;
        any = true;
      }
    }
    return any;
  }),
  touchFeed: jest.fn(async () => undefined),
  listFeedShifts: jest.fn(async (companyId: string, profileId: string) => {
    return shiftsBy.get(`${companyId}:${profileId}`) ?? [];
  }),
}));

jest.mock('../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async (companyId: string) => ({
    companyId,
    companyName: companyId === 'co-1' ? 'Laneway Cafe' : 'Other Venue',
    timezone: 'Australia/Sydney',
  })),
}));

import calendarRoutes from '../../src/routes/calendar.routes';

const app = express();
app.use(express.json());
app.use('/calendar', calendarRoutes);
app.use(errorHandler);

const make = async (who: string): Promise<string> => {
  const res = await request(app).post('/calendar/feed').set('x-test-user', who);
  expect(res.status).toBe(201);
  const url: string = res.body.data.url;
  return new URL(url).pathname.replace(/^\/api/, '');
};

const SHIFT = {
  id: 41,
  start: '2026-10-04T19:00:00.000Z',
  end: '2026-10-05T03:00:00.000Z',
  roleTag: 'employee',
  location: null,
  createdAt: '2026-09-28T01:30:00.000Z',
};

describe('calendar feed routes', () => {
  const savedApp = process.env.APP_URL;
  beforeEach(() => {
    tokens.clear();
    shiftsBy.clear();
    process.env.APP_URL = 'https://minishift.example.test';
  });
  afterAll(() => {
    if (savedApp === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = savedApp;
  });

  describe('managing a feed', () => {
    it('lets any signed-in person make their own, and says where it is only then', async () => {
      const res = await request(app)
        .post('/calendar/feed')
        .set('x-test-user', 'ann');
      expect(res.status).toBe(201);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.body.data.url).toMatch(
        /^https:\/\/minishift\.example\.test\/api\/calendar\/[A-Za-z0-9_-]{43}\.ics$/,
      );
      expect(res.body.data.webcalUrl).toMatch(/^webcal:\/\//);

      const status = await request(app)
        .get('/calendar/feed')
        .set('x-test-user', 'ann');
      expect(status.body.data.active).toBe(true);
      expect(JSON.stringify(status.body)).not.toContain('calendar/');
    });

    it('says there is no feed until one is made', async () => {
      const status = await request(app)
        .get('/calendar/feed')
        .set('x-test-user', 'ben');
      expect(status.status).toBe(200);
      expect(status.body.data).toEqual({
        active: false,
        createdAt: null,
        lastUsedAt: null,
      });
    });

    it('refuses someone who is not signed in', async () => {
      expect((await request(app).get('/calendar/feed')).status).toBe(401);
      expect((await request(app).post('/calendar/feed')).status).toBe(401);
      expect((await request(app).delete('/calendar/feed')).status).toBe(401);
    });

    it('revokes the feed and says whether there was one', async () => {
      await make('ann');
      const first = await request(app)
        .delete('/calendar/feed')
        .set('x-test-user', 'ann');
      expect(first.body.data).toEqual({ revoked: true });
      const second = await request(app)
        .delete('/calendar/feed')
        .set('x-test-user', 'ann');
      expect(second.body.data).toEqual({ revoked: false });
    });

    it('leaves other people’s feeds alone', async () => {
      const annsPath = await make('ann');
      await request(app).delete('/calendar/feed').set('x-test-user', 'ben');
      await request(app).delete('/calendar/feed').set('x-test-user', 'manager');
      expect((await request(app).get(annsPath)).status).toBe(200);
    });
  });

  describe('reading a feed, as a calendar app does', () => {
    it('answers with the person’s own shifts as an iCalendar file, with no login', async () => {
      const path = await make('ann');
      shiftsBy.set('co-1:ann', [SHIFT]);

      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(
        /^text\/calendar; charset=utf-8/,
      );
      expect(res.headers['content-disposition']).toContain('.ics');
      expect(res.headers['cache-control']).toBe('private, no-cache');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['x-robots-tag']).toContain('noindex');
      expect(res.text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
      expect(res.text).toContain('UID:shift-41@minishift.example.test');
      expect(res.text).toContain('SUMMARY:Shift at Laneway Cafe');
    });

    it('never shows another person’s shifts', async () => {
      const annsPath = await make('ann');
      const bensPath = await make('ben');
      shiftsBy.set('co-1:ann', [SHIFT]);
      shiftsBy.set('co-1:ben', [{ ...SHIFT, id: 99 }]);

      const ann = await request(app).get(annsPath);
      const ben = await request(app).get(bensPath);
      expect(ann.text).toContain('shift-41@');
      expect(ann.text).not.toContain('shift-99@');
      expect(ben.text).toContain('shift-99@');
      expect(ben.text).not.toContain('shift-41@');
    });

    it('answers 304 to a calendar app that already has this version', async () => {
      const path = await make('ann');
      shiftsBy.set('co-1:ann', [SHIFT]);
      const first = await request(app).get(path);
      const again = await request(app)
        .get(path)
        .set('If-None-Match', first.headers.etag);
      expect(again.status).toBe(304);
      expect(again.text).toBe('');
    });
  });

  describe('a URL that is not a live feed', () => {
    it('answers every kind of miss with the same 404', async () => {
      const revokedPath = await make('ann');
      await request(app).delete('/calendar/feed').set('x-test-user', 'ann');

      const neverMade = `/calendar/${'a'.repeat(43)}.ics`;
      const malformed = '/calendar/not-a-token.ics';
      const answers = await Promise.all(
        [revokedPath, neverMade, malformed].map((p) => request(app).get(p)),
      );
      for (const res of answers) {
        expect(res.status).toBe(404);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.text).toBe('Not found');
      }
      // Same status, same headers that matter, same body.
      expect(new Set(answers.map((r) => r.text)).size).toBe(1);
      expect(new Set(answers.map((r) => r.headers['content-type'])).size).toBe(
        1,
      );
    });

    it('stops working the moment a new feed replaces it', async () => {
      const oldPath = await make('ann');
      expect((await request(app).get(oldPath)).status).toBe(200);
      const newPath = await make('ann');
      expect(newPath).not.toBe(oldPath);
      expect((await request(app).get(oldPath)).status).toBe(404);
      expect((await request(app).get(newPath)).status).toBe(200);
    });

    it('is not reachable as an API call that needs a session', async () => {
      // The feed path must not depend on, or be confused with, /feed.
      const res = await request(app).get('/calendar/feed.ics');
      expect(res.status).toBe(404);
    });
  });
});
