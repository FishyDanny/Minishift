/**
 * Postgres row-level security as a second tenancy layer (#89), checked
 * against a real database: db/migrations/016_tenant_rls.sql and its
 * rollback, db/rollback/016_tenant_rls.sql.
 *
 * The point is what happens when the app-level scoping is missing. Every
 * query below that reads tenant data leaves out its `company_id` filter on
 * purpose, the way a bug would, and the database still returns only the
 * current company's rows.
 *
 * It needs a Postgres server it may create and drop a database on, given as
 * RLS_DATABASE_URL (CI's "Tenant RLS (Postgres)" job, or locally a throwaway
 * container). Without it the suite is skipped. It only ever creates, uses
 * and drops its own database, minishift_rls_test; the role minishift_tenant
 * is cluster-wide, so point it at a throwaway server.
 */
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import pg from 'pg';

const SERVER_URL = process.env.RLS_DATABASE_URL;
const TEST_DB = 'minishift_rls_test';
const describeWithDb = SERVER_URL ? describe : describe.skip;

// The CI job that exists to run this suite sets RLS_REQUIRED, so a missing
// or misspelt URL fails there instead of passing as a row of skips.
if (process.env.RLS_REQUIRED === '1' && !SERVER_URL) {
  throw new Error('RLS_REQUIRED is set but RLS_DATABASE_URL is not.');
}

const ROLLBACK_DIR = path.resolve(__dirname, '../../../db/rollback');

/**
 * Every rollback script, newest migration first. A later migration's tables
 * carry policies that call app_current_company_id(), which 016's rollback
 * drops, so theirs have to be undone before it is.
 */
const rollbackScripts = (): string[] =>
  fs
    .readdirSync(ROLLBACK_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .reverse()
    .map((name) => fs.readFileSync(path.join(ROLLBACK_DIR, name), 'utf8'));

const TENANT_POLICY = '(company_id = app_current_company_id())';
const COMPANIES_POLICY = '(id = app_current_company_id())';

/** Tables seeded below, each with a row for both companies. */
const SEEDED_TABLES = [
  'profiles',
  'rosters',
  'shifts',
  'availabilities',
  'policies',
  'employee_documents',
  'company_settings',
  'blocklists',
  'subscription_events',
  'shift_bids',
];

interface Tenant {
  companyId: string;
  profileId: string;
  rosterId: number;
  shiftIds: number[];
}

/**
 * The tables 016 puts a policy on, with `companies` listed separately. A
 * later migration adds its own tables, so the suite checks these are all
 * still covered rather than that nothing else exists.
 */
const TABLES_IN_016 = [
  'profiles',
  'codes',
  'rosters',
  'shifts',
  'availabilities',
  'trades',
  'shift_bids',
  'templates',
  'template_roster',
  'template_shifts',
  'api_keys',
  'company_settings',
  'roster_publish_receipts',
  'subscription_events',
  'profile_extensions',
  'policies',
  'policy_acknowledgements',
  'employee_documents',
  'onboarding_tasks',
  'offboarding_tasks',
  'screenings',
  'monitor_consents',
  'blocklists',
  'activity_events',
  'flagged_sites',
  'screenshots',
  'productivity_scores',
  'monitor_retention_settings',
];

/**
 * A table added by a migration after 016: its name, and a function that
 * inserts one row for a tenant. Each feature phase appends an entry here, and
 * the loops below then prove, for that table as for the seeded ones, that an
 * unscoped query sees only the current company and that no company set means
 * no rows.
 */
interface LaterTable {
  table: string;
  seed: (_db: pg.Pool, _tenant: Tenant) => Promise<void>;
}

const LATER_TABLES: LaterTable[] = [
  {
    // 017: the secret behind a person's iCal feed. One live row each.
    table: 'calendar_feed_tokens',
    seed: async (db, t) => {
      await db.query(
        `INSERT INTO calendar_feed_tokens (company_id, profile_id, token_hash)
         VALUES ($1, $2, $3)`,
        [t.companyId, t.profileId, sha256(t.companyId)],
      );
    },
  },
  {
    // 018: the append-only shift audit trail.
    table: 'shift_audit_events',
    seed: async (db, t) => {
      await db.query(
        `INSERT INTO shift_audit_events
           (company_id, event_type, actor_kind, actor_id, actor_label, shift_id)
         VALUES ($1, 'shift.created', 'user', $2, 'Seed Person', $3)`,
        [t.companyId, t.profileId, t.shiftIds[0]],
      );
    },
  },
  {
    // 019: the in-app notifications centre.
    table: 'notifications',
    seed: async (db, t) => {
      await db.query(
        `INSERT INTO notifications
           (company_id, recipient_id, type, title, body, source_event_id)
         VALUES ($1, $2, 'shift_assigned', 'New shift', 'You have a shift.', 1)`,
        [t.companyId, t.profileId],
      );
    },
  },
  {
    // 021: timecards, their append-only history, and payroll export batches.
    table: 'timecards',
    seed: async (db, t) => {
      await db.query(
        `INSERT INTO timecards
           (company_id, employee_id, employee_name, recorded_clock_in_at, clock_in_at,
            recorded_clock_out_at, clock_out_at, status)
         VALUES ($1, $2, 'Seed Person', now() - interval '2 hours', now() - interval '2 hours',
                 now() - interval '1 hour', now() - interval '1 hour', 'approved')`,
        [t.companyId, t.profileId],
      );
    },
  },
  {
    table: 'timecard_events',
    seed: async (db, t) => {
      await db.query(
        `INSERT INTO timecard_events
           (company_id, timecard_id, event_type, actor_label)
         VALUES ($1, gen_random_uuid(), 'clocked_in', 'Seed Person')`,
        [t.companyId],
      );
    },
  },
  {
    table: 'timecard_exports',
    seed: async (db, t) => {
      await db.query(
        `INSERT INTO timecard_exports
           (company_id, created_by_name, from_date, to_date, row_count, total_minutes, rounding_minutes)
         VALUES ($1, 'Seed Person', '2026-10-05', '2026-10-11', 0, 0, 0)`,
        [t.companyId],
      );
    },
  },
];

/** Every table the isolation loops cover. */
const isolatedTables = (): string[] =>
  SEEDED_TABLES.concat(LATER_TABLES.map((t) => t.table));

interface CountRow {
  n: number;
}

interface CompanyIdRow {
  company_id: string;
}

interface TableNameRow {
  table_name: string;
}

interface PolicyRow {
  tablename: string;
  qual: string | null;
  with_check: string | null;
}

interface RlsFlagsRow {
  relname: string;
  relrowsecurity: boolean;
  relforcerowsecurity: boolean;
}

interface ViewOptionsRow {
  relname: string;
  reloptions: string[] | null;
}

/** shift_id is a BIGINT, which node-postgres returns as a string. */
interface BidCountRow {
  shift_id: string;
  bid_count: number;
}

/** True when the view runs with the caller's rights, so RLS applies to it. */
function runsAsInvoker(view: ViewOptionsRow): boolean {
  return (view.reloptions ?? []).includes('security_invoker=on');
}

const sha256 = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

function databaseUrl(name: string): string {
  const url = new URL(SERVER_URL as string);
  url.pathname = `/${name}`;
  return url.toString();
}

describeWithDb('tenant row-level security (016)', () => {
  let admin: pg.Client;
  let pool: pg.Pool;
  let a: Tenant;
  let b: Tenant;

  /** The real boot-time runner (src/utils/migrate.ts), on the test pool. */
  const runMigrations = async (): Promise<void> => {
    await jest.isolateModulesAsync(async () => {
      jest.doMock('../../src/utils/database', () => ({ pool }));
      const migrate = await import('../../src/utils/migrate');
      await migrate.runMigrations();
    });
  };

  const count = async (sql: string, params: unknown[] = []) => {
    const res = await pool.query<CountRow>(sql, params);
    return res.rows[0].n;
  };

  /**
   * Runs `fn` the way the app would once RLS is live: one transaction, the
   * tenant role, and the company as a transaction-local setting. Always
   * rolled back, so nothing written here outlives the test.
   */
  const asTenant = async <T>(
    companyId: string | null,
    fn: (_client: pg.PoolClient) => Promise<T>,
  ): Promise<T> => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE minishift_tenant');
      if (companyId !== null) {
        await client.query("SELECT set_config('app.company_id', $1, true)", [
          companyId,
        ]);
      }
      return await fn(client);
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  };

  const seedTenant = async (name: string, shifts: number): Promise<Tenant> => {
    const company = await pool.query<{ id: string }>(
      'INSERT INTO companies (name) VALUES ($1) RETURNING id',
      [name],
    );
    const companyId = company.rows[0].id;
    const profile = await pool.query<{ id: string }>(
      `INSERT INTO profiles (email, password_hash, company_id)
       VALUES ($1, 'not-a-real-hash', $2) RETURNING id`,
      [`owner@${name.toLowerCase()}.test`, companyId],
    );
    const profileId = profile.rows[0].id;
    const roster = await pool.query<{ id: number }>(
      `INSERT INTO rosters (date, roster_name, company_id)
       VALUES ('2026-10-05', $1, $2) RETURNING id`,
      [`${name} week`, companyId],
    );
    const rosterId = roster.rows[0].id;
    const shiftIds: number[] = [];
    for (let i = 0; i < shifts; i += 1) {
      const shift = await pool.query<{ id: number }>(
        `INSERT INTO shifts (company_id, roster_id, time_start, time_end)
         VALUES ($1, $2, '2026-10-05T20:00:00Z', '2026-10-06T01:00:00Z')
         RETURNING id`,
        [companyId, rosterId],
      );
      shiftIds.push(shift.rows[0].id);
    }
    await pool.query(
      `INSERT INTO availabilities (employee_id, company_id, start, "end")
       VALUES ($1, $2, '2026-10-05T20:00:00Z', '2026-10-06T06:00:00Z')`,
      [profileId, companyId],
    );
    await pool.query(
      `INSERT INTO policies (company_id, title, body)
       VALUES ($1, 'Uniform', 'Black shirt.')`,
      [companyId],
    );
    await pool.query(
      'INSERT INTO employee_documents (profile_id, company_id) VALUES ($1, $2)',
      [profileId, companyId],
    );
    await pool.query('INSERT INTO company_settings (company_id) VALUES ($1)', [
      companyId,
    ]);
    await pool.query(
      `INSERT INTO blocklists (company_id, pattern) VALUES ($1, '*.example')`,
      [companyId],
    );
    await pool.query(
      'INSERT INTO subscription_events (event_id, company_id) VALUES ($1, $2)',
      [`evt_${name.toLowerCase()}`, companyId],
    );
    // One bid on the first shift, which the shift_bid_counts view counts.
    await pool.query(
      'INSERT INTO shift_bids (shift_id, bidder_id, company_id) VALUES ($1, $2, $3)',
      [shiftIds[0], profileId, companyId],
    );
    const tenant: Tenant = { companyId, profileId, rosterId, shiftIds };
    for (const later of LATER_TABLES) await later.seed(pool, tenant);
    return tenant;
  };

  const tablesWithCompanyId = async (): Promise<string[]> => {
    const res = await pool.query<TableNameRow>(
      `SELECT c.table_name
         FROM information_schema.columns c
         JOIN information_schema.tables t
           ON t.table_schema = c.table_schema AND t.table_name = c.table_name
        WHERE c.table_schema = 'public'
          AND c.column_name = 'company_id'
          AND t.table_type = 'BASE TABLE'
        ORDER BY 1`,
    );
    return res.rows.map((r) => r.table_name);
  };

  const publicViews = async (): Promise<ViewOptionsRow[]> => {
    const res = await pool.query<ViewOptionsRow>(
      `SELECT relname, reloptions FROM pg_class
        WHERE relnamespace = 'public'::regnamespace AND relkind = 'v'
        ORDER BY relname`,
    );
    return res.rows;
  };

  /** How many privileges on `table` are granted to PUBLIC (every role). */
  const publicGrantsOn = (table: string): Promise<number> =>
    count(
      `SELECT count(*)::int AS n
         FROM pg_class c, aclexplode(c.relacl) a
        WHERE c.oid = $1::regclass AND a.grantee = 0`,
      [`public.${table}`],
    );

  const tenantPolicies = async (): Promise<PolicyRow[]> => {
    const res = await pool.query<PolicyRow>(
      `SELECT tablename, qual, with_check FROM pg_policies
        WHERE schemaname = 'public' AND policyname = 'tenant_isolation'
        ORDER BY tablename`,
    );
    return res.rows;
  };

  beforeAll(async () => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);

    admin = new pg.Client({ connectionString: SERVER_URL });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${TEST_DB}`);

    pool = new pg.Pool({ connectionString: databaseUrl(TEST_DB), max: 4 });
    await runMigrations();

    a = await seedTenant('Alpha', 2);
    b = await seedTenant('Bravo', 1);
  }, 60000);

  afterAll(async () => {
    await pool?.end();
    if (admin) {
      await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
      // Left behind only if the rollback test did not get to run.
      await admin
        .query('DROP ROLE IF EXISTS minishift_tenant')
        .catch(() => undefined);
      await admin.end();
    }
    jest.restoreAllMocks();
  });

  it('is applied by the boot runner and recorded', async () => {
    expect(
      await count(
        "SELECT count(*)::int AS n FROM schema_migrations WHERE name = '016_tenant_rls.sql'",
      ),
    ).toBe(1);
  });

  it('covers every table with a company_id column, and companies', async () => {
    const tenantTables = await tablesWithCompanyId();
    // Everything 016 lists, and whatever later migrations added, each with
    // the same policy below.
    expect(tenantTables).toEqual(expect.arrayContaining(TABLES_IN_016));

    const policies = await tenantPolicies();
    const scoped = policies.filter((p) => p.tablename !== 'companies');
    expect(scoped.map((p) => p.tablename)).toEqual(tenantTables);
    for (const p of scoped) {
      expect(p.qual).toBe(TENANT_POLICY);
      expect(p.with_check).toBe(TENANT_POLICY);
    }
    const companies = policies.filter((p) => p.tablename === 'companies');
    expect(companies).toHaveLength(1);
    expect(companies[0].qual).toBe(COMPANIES_POLICY);
    expect(companies[0].with_check).toBe(COMPANIES_POLICY);

    const flags = await pool.query<RlsFlagsRow>(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class
        WHERE relnamespace = 'public'::regnamespace AND relname = ANY($1)`,
      [tenantTables.concat('companies')],
    );
    expect(flags.rows).toHaveLength(tenantTables.length + 1);
    for (const row of flags.rows) {
      expect(row.relrowsecurity).toBe(true);
      // Not forced: the owning user the app connects as today keeps its
      // access, which is what makes this migration safe to ship.
      expect(row.relforcerowsecurity).toBe(false);
    }
  });

  it('gives the tenant role no superuser, no RLS bypass and no login', async () => {
    const res = await pool.query<{
      rolsuper: boolean;
      rolbypassrls: boolean;
      rolcanlogin: boolean;
    }>(
      `SELECT rolsuper, rolbypassrls, rolcanlogin FROM pg_roles
        WHERE rolname = 'minishift_tenant'`,
    );
    expect(res.rows).toEqual([
      { rolsuper: false, rolbypassrls: false, rolcanlogin: false },
    ]);
  });

  it('leaves the owning user the app connects as today unaffected', async () => {
    // No role switch and no tenant setting: the app's current connection.
    expect(await count('SELECT count(*)::int AS n FROM shifts')).toBe(3);
    expect(
      await count(
        'SELECT count(*)::int AS n FROM companies WHERE id = ANY($1::uuid[])',
        [[a.companyId, b.companyId]],
      ),
    ).toBe(2);
  });

  it('an unscoped query sees only the current company', async () => {
    for (const table of isolatedTables()) {
      const own = await count(
        `SELECT count(*)::int AS n FROM ${table} WHERE company_id = $1`,
        [a.companyId],
      );
      const seen = await asTenant(a.companyId, (c) =>
        // No WHERE company_id: the filter a bug would leave out.
        c.query<CompanyIdRow>(`SELECT company_id FROM ${table}`),
      );
      expect({ table, rows: seen.rowCount }).toEqual({ table, rows: own });
      for (const row of seen.rows) {
        expect({ table, company: row.company_id }).toEqual({
          table,
          company: a.companyId,
        });
      }
    }

    const companies = await asTenant(a.companyId, (c) =>
      c.query<{ id: string }>('SELECT id FROM companies'),
    );
    expect(companies.rows).toEqual([{ id: a.companyId }]);

    const fromB = await asTenant(b.companyId, (c) =>
      c.query<{ id: number }>('SELECT id FROM shifts ORDER BY id'),
    );
    expect(fromB.rows.map((r) => r.id)).toEqual(b.shiftIds);
  });

  it("returns nothing for another company's row fetched by id", async () => {
    const res = await asTenant(a.companyId, (c) =>
      c.query('SELECT * FROM shifts WHERE id = $1', [b.shiftIds[0]]),
    );
    expect(res.rowCount).toBe(0);

    const profile = await asTenant(a.companyId, (c) =>
      c.query('SELECT * FROM profiles WHERE id = $1', [b.profileId]),
    );
    expect(profile.rowCount).toBe(0);
  });

  it('shows nothing when no tenant is set', async () => {
    for (const table of isolatedTables().concat('companies')) {
      const res = await asTenant(null, (c) =>
        c.query(`SELECT 1 FROM ${table}`),
      );
      expect({ table, rows: res.rowCount }).toEqual({ table, rows: 0 });
    }
  });

  it('treats a tenant setting that is not a uuid as an error, not a match', async () => {
    await expect(
      asTenant('not-a-uuid', (c) => c.query('SELECT 1 FROM shifts')),
    ).rejects.toThrow(/invalid input syntax for type uuid/);
  });

  it('cannot insert a row for another company', async () => {
    await expect(
      asTenant(a.companyId, (c) =>
        c.query(
          `INSERT INTO policies (company_id, title, body)
           VALUES ($1, 'Planted', 'Written into the other company.')`,
          [b.companyId],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("cannot update or delete another company's rows", async () => {
    const updated = await asTenant(a.companyId, (c) =>
      c.query("UPDATE policies SET title = 'Changed' WHERE company_id = $1", [
        b.companyId,
      ]),
    );
    expect(updated.rowCount).toBe(0);

    const deleted = await asTenant(a.companyId, (c) =>
      c.query('DELETE FROM shifts WHERE id = ANY($1)', [b.shiftIds]),
    );
    expect(deleted.rowCount).toBe(0);
  });

  it('cannot move one of its own rows to another company', async () => {
    await expect(
      asTenant(a.companyId, (c) =>
        c.query('UPDATE policies SET company_id = $1 WHERE company_id = $2', [
          b.companyId,
          a.companyId,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it('can still read and write its own rows', async () => {
    const written = await asTenant(a.companyId, async (c) => {
      await c.query(
        `INSERT INTO policies (company_id, title, body)
         VALUES ($1, 'Breaks', 'Thirty minutes.')`,
        [a.companyId],
      );
      const updated = await c.query(
        "UPDATE policies SET body = 'Forty minutes.' WHERE title = 'Breaks'",
      );
      const deleted = await c.query('DELETE FROM shifts WHERE id = $1', [
        a.shiftIds[0],
      ]);
      return { updated: updated.rowCount, deleted: deleted.rowCount };
    });
    expect(written).toEqual({ updated: 1, deleted: 1 });
  });

  it('keeps the tenant to its transaction on a pooled connection', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE minishift_tenant');
      await client.query("SELECT set_config('app.company_id', $1, true)", [
        a.companyId,
      ]);
      await client.query('COMMIT');

      // The next request on the same connection starts clean: back to the
      // connecting user, and no company left over from the last one.
      const after = await client.query<{ who: string; company: string }>(
        "SELECT current_user AS who, current_setting('app.company_id', true) AS company",
      );
      expect(after.rows[0].who).not.toBe('minishift_tenant');
      expect(after.rows[0].company ?? '').toBe('');

      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE minishift_tenant');
      const res = await client.query('SELECT 1 FROM shifts');
      expect(res.rowCount).toBe(0);
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  it("left the other company's rows exactly as they were", async () => {
    expect(
      await count(
        "SELECT count(*)::int AS n FROM policies WHERE company_id = $1 AND title = 'Uniform'",
        [b.companyId],
      ),
    ).toBe(1);
    expect(
      await count(
        'SELECT count(*)::int AS n FROM shifts WHERE company_id = $1',
        [b.companyId],
      ),
    ).toBe(1);
  });

  it('shows a tenant only its own bid counts through the shift_bid_counts view', async () => {
    // A view runs with its owner's rights unless it is security_invoker, and
    // the owner skips RLS. No company filter here, as a forgotten one would be.
    const own = await asTenant(a.companyId, (c) =>
      c.query<BidCountRow>('SELECT shift_id, bid_count FROM shift_bid_counts'),
    );
    expect(own.rows).toEqual([
      { shift_id: String(a.shiftIds[0]), bid_count: 1 },
    ]);

    const other = await asTenant(a.companyId, (c) =>
      c.query<BidCountRow>(
        'SELECT shift_id, bid_count FROM shift_bid_counts WHERE shift_id = $1',
        [b.shiftIds[0]],
      ),
    );
    expect(other.rowCount).toBe(0);

    const unset = await asTenant(null, (c) =>
      c.query('SELECT 1 FROM shift_bid_counts'),
    );
    expect(unset.rowCount).toBe(0);
  });

  it("still shows the owning user every company's bid counts through the view", async () => {
    const res = await pool.query<BidCountRow>(
      `SELECT shift_id, bid_count FROM shift_bid_counts
        WHERE shift_id = ANY($1::bigint[]) ORDER BY shift_id`,
      [[a.shiftIds[0], b.shiftIds[0]]],
    );
    expect(res.rows.map((r) => r.shift_id)).toEqual([
      String(a.shiftIds[0]),
      String(b.shiftIds[0]),
    ]);
  });

  it("runs every public view with the caller's rights", async () => {
    // The table catalogue test above cannot see views. A view added later,
    // or one rebuilt with CREATE OR REPLACE VIEW (which drops its options),
    // would otherwise reopen the hole without a test noticing.
    const views = await publicViews();
    expect(views.map((v) => v.relname)).toContain('shift_bid_counts');
    for (const view of views) {
      expect({ view: view.relname, invoker: runsAsInvoker(view) }).toEqual({
        view: view.relname,
        invoker: true,
      });
    }
  });

  it('keeps schema_migrations closed to the tenant role and to PUBLIC', async () => {
    // init.sql grants ALL on every table to PUBLIC, and the runner creates
    // schema_migrations before it runs init.sql, so PUBLIC holds it too.
    // Privileges add up: revoking from the tenant role alone left it open.
    // Each attempt rolls back, so nothing here survives even if it works.
    for (const sql of [
      "INSERT INTO schema_migrations (name) VALUES ('999_planted.sql')",
      "UPDATE schema_migrations SET name = name || '.x'",
      'DELETE FROM schema_migrations',
      'SELECT name FROM schema_migrations',
    ]) {
      await expect(asTenant(a.companyId, (c) => c.query(sql))).rejects.toThrow(
        /permission denied for table schema_migrations/,
      );
    }

    const held = await pool.query<{ held: boolean }>(
      `SELECT has_table_privilege(
         'minishift_tenant', 'public.schema_migrations',
         'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'
       ) AS held`,
    );
    expect(held.rows[0].held).toBe(false);
    expect(await publicGrantsOn('schema_migrations')).toBe(0);
  });

  it('stores only a SHA-256 hash for a calendar feed, one live token per person', async () => {
    const client = await pool.connect();
    try {
      // A raw token is not 64 hex characters, so it cannot be stored.
      await client.query('BEGIN');
      await expect(
        client.query(
          `INSERT INTO calendar_feed_tokens (company_id, profile_id, token_hash)
           VALUES ($1, $2, 'not-a-hash')`,
          [b.companyId, b.profileId],
        ),
      ).rejects.toThrow(/calendar_feed_tokens_token_hash_check/);
      await client.query('ROLLBACK');

      // Bravo already has a live token from the seed, so a second is refused...
      await client.query('BEGIN');
      await expect(
        client.query(
          `INSERT INTO calendar_feed_tokens (company_id, profile_id, token_hash)
           VALUES ($1, $2, $3)`,
          [b.companyId, b.profileId, sha256('another')],
        ),
      ).rejects.toThrow(/uq_calendar_feed_tokens_live/);
      await client.query('ROLLBACK');

      // ...until the first is revoked, and revoked rows do not count.
      await client.query('BEGIN');
      await client.query(
        'UPDATE calendar_feed_tokens SET revoked_at = now() WHERE profile_id = $1',
        [b.profileId],
      );
      await client.query(
        `INSERT INTO calendar_feed_tokens (company_id, profile_id, token_hash)
         VALUES ($1, $2, $3)`,
        [b.companyId, b.profileId, sha256('rotated')],
      );
      const live = await client.query<CountRow>(
        `SELECT count(*)::int AS n FROM calendar_feed_tokens
          WHERE profile_id = $1 AND revoked_at IS NULL`,
        [b.profileId],
      );
      expect(live.rows[0].n).toBe(1);
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  describe('the shift audit trail is append-only (018)', () => {
    it('refuses to update, delete or truncate a row, even for the owner', async () => {
      await expect(
        pool.query(
          "UPDATE shift_audit_events SET event_type = 'shift.deleted'",
        ),
      ).rejects.toThrow(/append-only \(UPDATE refused\)/);
      await expect(
        pool.query('DELETE FROM shift_audit_events'),
      ).rejects.toThrow(/append-only \(DELETE refused\)/);
      await expect(pool.query('TRUNCATE shift_audit_events')).rejects.toThrow(
        /append-only \(TRUNCATE refused\)/,
      );
      expect(
        await count('SELECT count(*)::int AS n FROM shift_audit_events'),
      ).toBe(2);
    });

    it('allows a delete only inside a transaction that sets the purge flag', async () => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query("SET LOCAL minishift.audit_purge = 'on'");
        const purged = await client.query(
          'DELETE FROM shift_audit_events WHERE company_id = $1',
          [b.companyId],
        );
        expect(purged.rowCount).toBe(1);
        // Still no UPDATE, flag or not.
        await expect(
          client.query("UPDATE shift_audit_events SET event_type = 'x'"),
        ).rejects.toThrow(/append-only \(UPDATE refused\)/);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });

    it('lets the tenant role add and read events but not change or remove them', async () => {
      const added = await asTenant(a.companyId, async (c) => {
        await c.query(
          `INSERT INTO shift_audit_events
             (company_id, event_type, actor_kind, actor_label)
           VALUES ($1, 'shift.updated', 'system', 'System')`,
          [a.companyId],
        );
        return c.query('SELECT 1 FROM shift_audit_events');
      });
      expect(added.rowCount).toBe(2);
      for (const sql of [
        "UPDATE shift_audit_events SET event_type = 'x'",
        'DELETE FROM shift_audit_events',
        'TRUNCATE shift_audit_events',
      ]) {
        await expect(
          asTenant(a.companyId, (c) => c.query(sql)),
        ).rejects.toThrow(/permission denied for table shift_audit_events/);
      }
    });

    it('keeps a shift’s history after the shift is deleted', async () => {
      const shiftId = a.shiftIds[1];
      await pool.query(
        `INSERT INTO shift_audit_events
           (company_id, event_type, actor_kind, actor_label, shift_id)
         VALUES ($1, 'shift.created', 'system', 'System', $2)`,
        [a.companyId, shiftId],
      );
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM shifts WHERE id = $1', [shiftId]);
        const left = await client.query<CountRow>(
          'SELECT count(*)::int AS n FROM shift_audit_events WHERE shift_id = $1',
          [shiftId],
        );
        expect(left.rows[0].n).toBe(1);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });

    it('keeps a leaver’s events, with their name, once their profile is gone', async () => {
      // The foreign keys' ON DELETE SET NULL runs as an UPDATE from inside
      // Postgres's own trigger. The guard lets exactly that one change
      // through, and nothing a client sends by hand.
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const leaver = await client.query<{ id: string }>(
          `INSERT INTO profiles (email, password_hash, company_id)
           VALUES ('leaver@alpha.test', 'not-a-real-hash', $1) RETURNING id`,
          [a.companyId],
        );
        const leaverId = leaver.rows[0].id;
        const event = await client.query<{ id: string }>(
          `INSERT INTO shift_audit_events
             (company_id, event_type, actor_kind, actor_id, actor_label,
              subject_employee_id, subject_label, shift_id)
           VALUES ($1, 'shift.assigned', 'user', $2, 'Lee Leaver',
                   $2, 'Lee Leaver', $3)
           RETURNING id`,
          [a.companyId, leaverId, a.shiftIds[0]],
        );
        const eventId = event.rows[0].id;
        await client.query('DELETE FROM profiles WHERE id = $1', [leaverId]);
        const left = await client.query<{
          actor_id: string | null;
          actor_label: string;
          subject_employee_id: string | null;
          subject_label: string | null;
          shift_id: string;
        }>(
          `SELECT actor_id, actor_label, subject_employee_id, subject_label,
                  shift_id
             FROM shift_audit_events WHERE id = $1`,
          [eventId],
        );
        expect(left.rows[0]).toEqual({
          actor_id: null,
          actor_label: 'Lee Leaver',
          subject_employee_id: null,
          subject_label: 'Lee Leaver',
          shift_id: String(a.shiftIds[0]),
        });
        // The same change sent by a client is still refused.
        await expect(
          client.query(
            'UPDATE shift_audit_events SET actor_id = NULL WHERE id = $1',
            [eventId],
          ),
        ).rejects.toThrow(/append-only \(UPDATE refused\)/);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });
  });

  it('tells a person about an event at most once per kind, and only with an in-app link', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await expect(
        client.query(
          `INSERT INTO notifications
             (company_id, recipient_id, type, title, body, source_event_id)
           VALUES ($1, $2, 'shift_assigned', 't', 'b', 1)`,
          [a.companyId, a.profileId],
        ),
      ).rejects.toThrow(/uq_notifications_event_recipient/);
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await expect(
        client.query(
          `INSERT INTO notifications (company_id, recipient_id, type, title, body, link)
           VALUES ($1, $2, 'bid_lost', 't', 'b', 'https://elsewhere.example')`,
          [a.companyId, a.profileId],
        ),
      ).rejects.toThrow(/notifications_link_check/);
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  it('has the index the analytics date ranges use (020)', async () => {
    expect(
      await count(
        `SELECT count(*)::int AS n FROM pg_indexes
          WHERE tablename = 'shifts' AND indexname = 'idx_shifts_company_time'`,
      ),
    ).toBe(1);
  });

  describe('timecards keep their integrity in the database (021)', () => {
    const open = (client: pg.PoolClient, who: string, company: string) =>
      client.query(
        `INSERT INTO timecards
           (company_id, employee_id, employee_name, recorded_clock_in_at, clock_in_at)
         VALUES ($1, $2, 'Test Person', now(), now())`,
        [company, who],
      );

    it('allows one open card per person', async () => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await open(client, a.profileId, a.companyId);
        await expect(open(client, a.profileId, a.companyId)).rejects.toThrow(
          /uq_timecards_one_open/,
        );
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });

    it('never changes a recorded punch, though the working time may be corrected', async () => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await open(client, b.profileId, b.companyId);
        await expect(
          client.query(
            "UPDATE timecards SET recorded_clock_in_at = now() - interval '1 hour' WHERE employee_id = $1 AND clock_out_at IS NULL",
            [b.profileId],
          ),
        ).rejects.toThrow(/recorded punch times are never changed/);
        await client.query('ROLLBACK');

        await client.query('BEGIN');
        await open(client, b.profileId, b.companyId);
        await client.query(
          "UPDATE timecards SET clock_in_at = now() - interval '1 hour' WHERE employee_id = $1 AND clock_out_at IS NULL",
          [b.profileId],
        );
        // The raw clock-out can be set once, from empty, and then not again.
        await client.query(
          "UPDATE timecards SET recorded_clock_out_at = now() + interval '1 hour', clock_out_at = now() + interval '1 hour' WHERE employee_id = $1 AND clock_out_at IS NULL",
          [b.profileId],
        );
        await expect(
          client.query(
            "UPDATE timecards SET recorded_clock_out_at = now() + interval '2 hours' WHERE employee_id = $1",
            [b.profileId],
          ),
        ).rejects.toThrow(/never changed/);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });

    it('locks an exported card and refuses to delete one', async () => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await open(client, b.profileId, b.companyId);
        await client.query(
          'UPDATE timecards SET export_batch_id = gen_random_uuid() WHERE employee_id = $1 AND clock_out_at IS NULL',
          [b.profileId],
        );
        await expect(
          client.query(
            'UPDATE timecards SET break_minutes = 5 WHERE employee_id = $1 AND clock_out_at IS NULL',
            [b.profileId],
          ),
        ).rejects.toThrow(/exported and is locked/);
        await client.query('ROLLBACK');
        await client.query('BEGIN');
        await expect(client.query('DELETE FROM timecards')).rejects.toThrow(
          /cannot be deleted/,
        );
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });

    it('keeps timecard_events append-only, and out of the tenant role’s hands to change', async () => {
      await expect(
        pool.query("UPDATE timecard_events SET reason = 'x'"),
      ).rejects.toThrow(/append-only \(UPDATE refused\)/);
      await expect(pool.query('DELETE FROM timecard_events')).rejects.toThrow(
        /append-only \(DELETE refused\)/,
      );
      await expect(
        asTenant(a.companyId, (c) =>
          c.query("UPDATE timecard_events SET reason = 'x'"),
        ),
      ).rejects.toThrow(/permission denied for table timecard_events/);
    });

    it('keeps a leaver’s cards and events, with their name, once their profile is gone', async () => {
      // As for shift_audit_events (018): the foreign keys' ON DELETE SET NULL
      // runs as an UPDATE from inside Postgres's own trigger, and the guards
      // let exactly that one change through, even on an exported card, so a
      // person who ever clocked in can still be removed. The same change sent
      // by a client is refused as before.
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const leaver = await client.query<{ id: string }>(
          `INSERT INTO profiles (email, password_hash, company_id)
           VALUES ('leaver-tc@alpha.test', 'not-a-real-hash', $1) RETURNING id`,
          [a.companyId],
        );
        const leaverId = leaver.rows[0].id;
        const card = await client.query<{ id: string }>(
          `INSERT INTO timecards
             (company_id, employee_id, employee_name, recorded_clock_in_at, clock_in_at,
              recorded_clock_out_at, clock_out_at, status, decided_by, decided_by_name,
              decided_at, export_batch_id)
           VALUES ($1, $2, 'Lee Leaver', now() - interval '3 hours', now() - interval '3 hours',
                   now() - interval '1 hour', now() - interval '1 hour', 'approved', $2,
                   'Lee Leaver', now(), gen_random_uuid())
           RETURNING id`,
          [a.companyId, leaverId],
        );
        const cardId = card.rows[0].id;
        const event = await client.query<{ id: string }>(
          `INSERT INTO timecard_events
             (company_id, timecard_id, event_type, actor_id, actor_label)
           VALUES ($1, $2, 'approved', $3, 'Lee Leaver') RETURNING id`,
          [a.companyId, cardId, leaverId],
        );
        const eventId = event.rows[0].id;
        await client.query('DELETE FROM profiles WHERE id = $1', [leaverId]);
        const cardLeft = await client.query<{
          employee_id: string | null;
          employee_name: string;
          decided_by: string | null;
          decided_by_name: string | null;
          exported: boolean;
        }>(
          `SELECT employee_id, employee_name, decided_by, decided_by_name,
                  export_batch_id IS NOT NULL AS exported
             FROM timecards WHERE id = $1`,
          [cardId],
        );
        expect(cardLeft.rows[0]).toEqual({
          employee_id: null,
          employee_name: 'Lee Leaver',
          decided_by: null,
          decided_by_name: 'Lee Leaver',
          exported: true,
        });
        const eventLeft = await client.query<{
          actor_id: string | null;
          actor_label: string;
        }>('SELECT actor_id, actor_label FROM timecard_events WHERE id = $1', [
          eventId,
        ]);
        expect(eventLeft.rows[0]).toEqual({
          actor_id: null,
          actor_label: 'Lee Leaver',
        });
        // The same changes sent by a client are still refused. Each refusal
        // aborts the transaction, so each sits in its own savepoint.
        await client.query('SAVEPOINT by_hand');
        await expect(
          client.query(
            'UPDATE timecards SET employee_id = NULL WHERE id = $1',
            [cardId],
          ),
        ).rejects.toThrow(/exported and is locked/);
        await client.query('ROLLBACK TO SAVEPOINT by_hand');
        await expect(
          client.query(
            'UPDATE timecard_events SET actor_id = NULL WHERE id = $1',
            [eventId],
          ),
        ).rejects.toThrow(/append-only \(UPDATE refused\)/);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });
  });

  // Last: it takes the migration off and puts it back.
  it('rolls back cleanly, and the runner applies it again', async () => {
    const policiesBefore = (await tenantPolicies()).length;
    const rollbacks = rollbackScripts();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const rollback of rollbacks) await client.query(rollback);
      await client.query('COMMIT');
    } finally {
      client.release();
    }

    expect(await tenantPolicies()).toEqual([]);
    expect(
      await count(
        `SELECT count(*)::int AS n FROM pg_class
          WHERE relnamespace = 'public'::regnamespace AND relrowsecurity`,
      ),
    ).toBe(0);
    // The views go back to running with their owner's rights, as init.sql
    // made them.
    for (const view of await publicViews()) {
      expect({ view: view.relname, invoker: runsAsInvoker(view) }).toEqual({
        view: view.relname,
        invoker: false,
      });
    }
    // schema_migrations is open to PUBLIC again, as init.sql left it.
    expect(await publicGrantsOn('schema_migrations')).toBeGreaterThan(0);
    expect(
      await count(
        "SELECT count(*)::int AS n FROM pg_proc WHERE proname = 'app_current_company_id'",
      ),
    ).toBe(0);
    expect(
      await count(
        "SELECT count(*)::int AS n FROM schema_migrations WHERE name = '016_tenant_rls.sql'",
      ),
    ).toBe(0);
    // Nothing in this database still grants the role anything.
    expect(
      await count(
        `SELECT count(*)::int AS n FROM pg_class
          WHERE relnamespace = 'public'::regnamespace
            AND relacl::text LIKE '%minishift_tenant%'`,
      ),
    ).toBe(0);
    expect(
      await count(
        "SELECT count(*)::int AS n FROM pg_default_acl WHERE defaclacl::text LIKE '%minishift_tenant%'",
      ),
    ).toBe(0);
    // The role goes too, unless another database on the server still uses
    // it (roles are cluster-wide); the rollback says so and keeps it then.
    const roleLeft = await count(
      "SELECT count(*)::int AS n FROM pg_roles WHERE rolname = 'minishift_tenant'",
    );
    if (roleLeft > 0) {
      expect(
        await count(
          `SELECT count(*)::int AS n FROM pg_shdepend d
             JOIN pg_roles r ON r.oid = d.refobjid
            WHERE r.rolname = 'minishift_tenant'
              AND d.dbid <> (SELECT oid FROM pg_database WHERE datname = current_database())`,
        ),
      ).toBeGreaterThan(0);
    }
    // The data was never touched.
    expect(await count('SELECT count(*)::int AS n FROM shifts')).toBe(3);

    // Safe to run a second time.
    for (const rollback of rollbacks) await pool.query(rollback);

    await runMigrations();
    expect(
      await count(
        "SELECT count(*)::int AS n FROM schema_migrations WHERE name = '016_tenant_rls.sql'",
      ),
    ).toBe(1);
    expect((await tenantPolicies()).length).toBe(policiesBefore);
    for (const view of await publicViews()) {
      expect({ view: view.relname, invoker: runsAsInvoker(view) }).toEqual({
        view: view.relname,
        invoker: true,
      });
    }
    expect(await publicGrantsOn('schema_migrations')).toBe(0);
    const again = await asTenant(a.companyId, (c) =>
      c.query<CompanyIdRow>('SELECT company_id FROM shifts'),
    );
    expect(again.rowCount).toBe(2);
  });
});
