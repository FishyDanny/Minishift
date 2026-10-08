/**
 * The analytics queries (#8) against a real database: which shifts are read,
 * that cancelled ones and other companies' are not, and the activity counts.
 */
import type pg from 'pg';
import {
  createTestDatabase,
  describeWithDb,
  loadWithPool,
  type TestDatabase,
} from './helpers/database';

type Repo = typeof import('../../src/data-access/analytics.repository');

describeWithDb('analytics repository', () => {
  let db: TestDatabase;
  let pool: pg.Pool;
  let repo: Repo;
  let a: string;
  let b: string;
  let ann: string;

  const shift = (
    company: string,
    who: string | null,
    start: string,
    status = 'scheduled',
  ) =>
    pool.query(
      `INSERT INTO shifts (company_id, employee_id, time_start, time_end, status)
       VALUES ($1, $2, $3, $4::timestamptz + interval '8 hours', $5)`,
      [company, who, start, start, status],
    );

  beforeAll(async () => {
    db = await createTestDatabase('minishift_analytics_test');
    await db.migrate();
    pool = db.pool;
    repo = await loadWithPool(pool, async () =>
      jest.requireActual<Repo>('../../src/data-access/analytics.repository'),
    );
    const c = await pool.query<{ id: string }>(
      "INSERT INTO companies (name) VALUES ('A'), ('B') RETURNING id",
    );
    a = c.rows[0].id;
    b = c.rows[1].id;
    ann = (
      await pool.query<{ id: string }>(
        `INSERT INTO profiles (email, password_hash, company_id, first_name, last_name)
         VALUES ('ann@a.test', 'x', $1, 'Ann', 'Lee') RETURNING id`,
        [a],
      )
    ).rows[0].id;
    await shift(a, ann, '2026-10-05T00:00:00Z');
    await shift(a, null, '2026-10-06T00:00:00Z');
    await shift(a, ann, '2026-10-07T00:00:00Z', 'cancelled');
    await shift(a, ann, '2026-11-20T00:00:00Z');
    await shift(b, null, '2026-10-05T00:00:00Z');
  }, 60000);

  afterAll(async () => {
    await db?.drop();
  });

  it('reads the company’s shifts in the range, not cancelled ones or other companies’', async () => {
    const rows = await repo.getShiftsForAnalytics(
      a,
      new Date('2026-10-01T00:00:00Z'),
      new Date('2026-10-31T00:00:00Z'),
    );
    expect(rows.map((r) => r.name)).toEqual(['Ann Lee', null]);
    expect(rows[0].employeeId).toBe(ann);
    expect(rows[1].employeeId).toBeNull();
  });

  it('uses the index for a company range', async () => {
    await pool.query('SET enable_seqscan = off');
    const plan = await pool.query<{ 'QUERY PLAN': string }>(
      `EXPLAIN SELECT 1 FROM shifts WHERE company_id = $1
        AND time_start >= '2026-10-01' AND time_start < '2026-10-31'`,
      [a],
    );
    await pool.query('RESET enable_seqscan');
    expect(plan.rows.map((r) => r['QUERY PLAN']).join('\n')).toMatch(
      /idx_shifts_company_time|idx_shifts_company_id|idx_shifts_time_start/,
    );
  });

  it('counts this company’s trades and bids in the range', async () => {
    const sh = await pool.query<{ id: string }>(
      `SELECT id FROM shifts WHERE company_id = $1 ORDER BY id LIMIT 2`,
      [a],
    );
    const [s1, s2] = sh.rows.map((r) => r.id);
    await pool.query(
      `INSERT INTO trades (posted_shift_id, offered_shift_id, company_id, shift_owner_id,
                           offering_employee_id, manager_review_status, created_at)
       VALUES ($1, $2, $3, $4, $4, 'approved', '2026-10-10T00:00:00Z'),
              ($1, $2, $3, $4, $4, 'rejected', '2026-10-11T00:00:00Z'),
              ($1, $2, $3, $4, $4, 'pending',  '2026-12-01T00:00:00Z')`,
      [s1, s2, a, ann],
    );
    await pool.query(
      `INSERT INTO shift_bids (shift_id, bidder_id, company_id, created_at)
       VALUES ($1, $2, $3, '2026-10-12T00:00:00Z')`,
      [s2, ann, a],
    );
    const counts = await repo.getActivityCounts(
      a,
      new Date('2026-10-01T00:00:00Z'),
      new Date('2026-11-01T00:00:00Z'),
    );
    expect(counts).toEqual({
      tradesRequested: 2,
      tradesApproved: 1,
      tradesRejected: 1,
      bidsPlaced: 1,
    });
    expect(
      (
        await repo.getActivityCounts(
          b,
          new Date('2026-10-01'),
          new Date('2026-11-01'),
        )
      ).tradesRequested,
    ).toBe(0);
  });

  it('reads what publishes recorded, for the company and the weeks given', async () => {
    await pool.query(
      `INSERT INTO roster_publish_receipts
         (company_id, published_by_name, week_start, week_end, timezone, limits, totals, violations)
       VALUES ($1, 'Dana', '2026-10-05', '2026-10-11', 'Australia/Sydney', '{}', '{}',
               '[{"employeeId":"x","employeeName":"Ann","rule":"rest","detail":"d"}]')`,
      [a],
    );
    expect(
      await repo.getReceiptViolations(a, '2026-10-01', '2026-10-31'),
    ).toHaveLength(1);
    expect(
      await repo.getReceiptViolations(a, '2026-11-01', '2026-11-30'),
    ).toHaveLength(0);
    expect(
      await repo.getReceiptViolations(b, '2026-10-01', '2026-10-31'),
    ).toHaveLength(0);
  });
});
