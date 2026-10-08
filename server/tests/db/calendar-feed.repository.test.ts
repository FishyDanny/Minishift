/**
 * The calendar feed's SQL (#5) against a real database: which shifts reach a
 * person's feed, and how a token is replaced, revoked and found. The service
 * and the route are tested with fakes; the part that only a database can get
 * wrong is here.
 */
import type pg from 'pg';
import {
  createTestDatabase,
  describeWithDb,
  loadWithPool,
  type TestDatabase,
} from './helpers/database';
import { hashFeedToken } from '../../src/utils/feed-token';

type Repo = typeof import('../../src/data-access/calendar-feed.repository');

// The service asks for 7 days back and 120 days ahead of now (10 Oct 2026 here).
const FROM = new Date('2026-09-28T00:00:00.000Z');
const TO = new Date('2027-02-02T00:00:00.000Z');

describeWithDb('calendar feed repository', () => {
  let db: TestDatabase;
  let pool: pg.Pool;
  let repo: Repo;
  let companyA: string;
  let companyB: string;
  let ann: string;
  let ben: string;
  let carl: string;
  let published: number;
  let draft: number;

  const profile = async (email: string, company: string): Promise<string> => {
    const res = await pool.query<{ id: string }>(
      `INSERT INTO profiles (email, password_hash, company_id)
       VALUES ($1, 'not-a-real-hash', $2) RETURNING id`,
      [email, company],
    );
    return res.rows[0].id;
  };

  const roster = async (
    company: string,
    publishedAt: string | null,
  ): Promise<number> => {
    const res = await pool.query<{ id: string }>(
      `INSERT INTO rosters (date, roster_name, company_id, published_at)
       VALUES ('2026-10-05', 'week', $1, $2) RETURNING id`,
      [company, publishedAt],
    );
    return Number(res.rows[0].id);
  };

  const shift = async (s: {
    company: string;
    who: string | null;
    roster: number | null;
    start: string;
    end: string;
    status?: string;
    location?: string;
  }): Promise<number> => {
    const res = await pool.query<{ id: string }>(
      `INSERT INTO shifts
         (company_id, employee_id, roster_id, time_start, time_end, status, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        s.company,
        s.who,
        s.roster,
        s.start,
        s.end,
        s.status ?? 'scheduled',
        s.location ?? null,
      ],
    );
    return Number(res.rows[0].id);
  };

  beforeAll(async () => {
    db = await createTestDatabase('minishift_feed_test');
    await db.migrate();
    pool = db.pool;
    repo = await loadWithPool(
      pool,
      () => import('../../src/data-access/calendar-feed.repository'),
    );

    const a = await pool.query<{ id: string }>(
      "INSERT INTO companies (name) VALUES ('Laneway Cafe') RETURNING id",
    );
    const b = await pool.query<{ id: string }>(
      "INSERT INTO companies (name) VALUES ('Other Venue') RETURNING id",
    );
    companyA = a.rows[0].id;
    companyB = b.rows[0].id;
    ann = await profile('ann@laneway.test', companyA);
    ben = await profile('ben@laneway.test', companyA);
    carl = await profile('carl@other.test', companyB);
    published = await roster(companyA, '2026-10-01T00:00:00Z');
    draft = await roster(companyA, null);
  }, 60000);

  afterAll(async () => {
    await db?.drop();
  });

  describe('listFeedShifts', () => {
    let included: number[];

    beforeAll(async () => {
      const day = (d: number, h: number) =>
        new Date(Date.UTC(2026, 9, d, h)).toISOString();
      included = [
        // On a published roster, scheduled, in the window.
        await shift({
          company: companyA,
          who: ann,
          roster: published,
          start: day(6, 20),
          end: day(7, 4),
          location: 'Shop 2, 10 Lane St',
        }),
        // Active counts too.
        await shift({
          company: companyA,
          who: ann,
          roster: published,
          start: day(8, 20),
          end: day(9, 4),
          status: 'active',
        }),
        // Began before the window and ends inside it: overlaps, so included.
        await shift({
          company: companyA,
          who: ann,
          roster: published,
          start: '2026-09-27T20:00:00Z',
          end: '2026-09-28T04:00:00Z',
        }),
      ];
      // Everything below must stay out of Ann's feed.
      await shift({
        company: companyA,
        who: ann,
        roster: draft,
        start: day(10, 20),
        end: day(11, 4),
      });
      await shift({
        company: companyA,
        who: ann,
        roster: null,
        start: day(10, 20),
        end: day(11, 4),
      });
      await shift({
        company: companyA,
        who: ann,
        roster: published,
        start: day(12, 20),
        end: day(13, 4),
        status: 'cancelled',
      });
      await shift({
        company: companyA,
        who: ann,
        roster: published,
        start: day(12, 20),
        end: day(13, 4),
        status: 'completed',
      });
      await shift({
        company: companyA,
        who: ann,
        roster: published,
        start: '2026-08-01T00:00:00Z',
        end: '2026-08-01T08:00:00Z',
      });
      await shift({
        company: companyA,
        who: ann,
        roster: published,
        start: '2027-06-01T00:00:00Z',
        end: '2027-06-01T08:00:00Z',
      });
      await shift({
        company: companyA,
        who: ben,
        roster: published,
        start: day(6, 20),
        end: day(7, 4),
      });
      await shift({
        company: companyA,
        who: null,
        roster: published,
        start: day(6, 20),
        end: day(7, 4),
      });
      // The same person id in another company's data cannot exist, but a
      // shift of another company's own is never in Ann's feed either.
      const otherRoster = await roster(companyB, '2026-10-01T00:00:00Z');
      await shift({
        company: companyB,
        who: carl,
        roster: otherRoster,
        start: day(6, 20),
        end: day(7, 4),
      });
    });

    it('lists only the person’s own published, live shifts in the window, earliest first', async () => {
      const shifts = await repo.listFeedShifts(companyA, ann, FROM, TO);
      expect(shifts.map((s) => Number(s.id))).toEqual([
        included[2],
        included[0],
        included[1],
      ]);
      expect(shifts[1].location).toBe('Shop 2, 10 Lane St');
      expect(shifts[1].roleTag).toBe('employee');
    });

    it('never returns another person’s shift', async () => {
      const shifts = await repo.listFeedShifts(companyA, ben, FROM, TO);
      expect(shifts).toHaveLength(1);
      const others = await repo.listFeedShifts(companyA, carl, FROM, TO);
      expect(others).toEqual([]);
    });

    it('is scoped to the company it is given', async () => {
      // Carl's shift is real, but not under company A.
      expect(await repo.listFeedShifts(companyB, carl, FROM, TO)).toHaveLength(
        1,
      );
      expect(await repo.listFeedShifts(companyA, carl, FROM, TO)).toEqual([]);
      expect(await repo.listFeedShifts(companyB, ann, FROM, TO)).toEqual([]);
    });

    it('includes a shift once its roster is published', async () => {
      const before = await repo.listFeedShifts(companyA, ann, FROM, TO);
      await pool.query(
        'UPDATE rosters SET published_at = now() WHERE id = $1',
        [draft],
      );
      const after = await repo.listFeedShifts(companyA, ann, FROM, TO);
      expect(after.length).toBe(before.length + 1);
      await pool.query('UPDATE rosters SET published_at = NULL WHERE id = $1', [
        draft,
      ]);
    });
  });

  describe('tokens', () => {
    it('finds a live token by its hash, with the person and company it names', async () => {
      const hash = hashFeedToken('token-one');
      await repo.replaceFeed(companyA, ann, hash);
      const owner = await repo.findLiveTokenByHash(hash);
      expect(owner).toMatchObject({ companyId: companyA, profileId: ann });
      expect(await repo.findLiveTokenByHash(hashFeedToken('nobody'))).toBe(
        null,
      );
    });

    it('replaces the live token, so the old one stops working at once', async () => {
      const first = hashFeedToken('first');
      const second = hashFeedToken('second');
      await repo.replaceFeed(companyA, ben, first);
      await repo.replaceFeed(companyA, ben, second);

      expect(await repo.findLiveTokenByHash(first)).toBeNull();
      expect(await repo.findLiveTokenByHash(second)).not.toBeNull();
      const live = await pool.query(
        `SELECT 1 FROM calendar_feed_tokens
          WHERE profile_id = $1 AND revoked_at IS NULL`,
        [ben],
      );
      expect(live.rowCount).toBe(1);
    });

    it('stores the hash and never the token', async () => {
      const rows = await pool.query<{ token_hash: string }>(
        'SELECT token_hash FROM calendar_feed_tokens',
      );
      for (const row of rows.rows) {
        expect(row.token_hash).toMatch(/^[0-9a-f]{64}$/);
        expect(row.token_hash).not.toContain('token');
      }
    });

    it('revokes a token, and says whether there was one', async () => {
      const hash = hashFeedToken('to-revoke');
      await repo.replaceFeed(companyB, carl, hash);
      expect(await repo.revokeFeed(companyB, carl)).toBe(true);
      expect(await repo.findLiveTokenByHash(hash)).toBeNull();
      expect(await repo.revokeFeed(companyB, carl)).toBe(false);
    });

    it('cannot revoke another company’s feed', async () => {
      const hash = hashFeedToken('guarded');
      await repo.replaceFeed(companyB, carl, hash);
      expect(await repo.revokeFeed(companyA, carl)).toBe(false);
      expect(await repo.findLiveTokenByHash(hash)).not.toBeNull();
    });

    it('stops finding a token whose person has left the company', async () => {
      const hash = hashFeedToken('moved');
      await repo.replaceFeed(companyA, ann, hash);
      await pool.query('UPDATE profiles SET company_id = $1 WHERE id = $2', [
        companyB,
        ann,
      ]);
      expect(await repo.findLiveTokenByHash(hash)).toBeNull();
      await pool.query('UPDATE profiles SET company_id = $1 WHERE id = $2', [
        companyA,
        ann,
      ]);
    });

    it('reports the live feed, and nothing once it is revoked', async () => {
      await repo.replaceFeed(companyA, ann, hashFeedToken('status'));
      const live = await repo.getLiveFeed(companyA, ann);
      expect(live?.createdAt).toBeInstanceOf(Date);
      expect(live?.lastUsedAt).toBeNull();
      await repo.revokeFeed(companyA, ann);
      expect(await repo.getLiveFeed(companyA, ann)).toBeNull();
    });

    it('records a read at most once every ten minutes', async () => {
      const hash = hashFeedToken('touched');
      await repo.replaceFeed(companyA, ann, hash);
      const owner = await repo.findLiveTokenByHash(hash);
      const tokenId = (owner as { tokenId: string }).tokenId;

      await repo.touchFeed(tokenId);
      const first = await repo.getLiveFeed(companyA, ann);
      expect(first?.lastUsedAt).toBeInstanceOf(Date);

      await repo.touchFeed(tokenId);
      const second = await repo.getLiveFeed(companyA, ann);
      expect(second?.lastUsedAt?.getTime()).toBe(first?.lastUsedAt?.getTime());

      await pool.query(
        `UPDATE calendar_feed_tokens
            SET last_used_at = now() - interval '11 minutes' WHERE id = $1`,
        [tokenId],
      );
      await repo.touchFeed(tokenId);
      const third = await repo.getLiveFeed(companyA, ann);
      expect(third?.lastUsedAt?.getTime()).toBeGreaterThan(Date.now() - 60_000);
    });
  });
});
