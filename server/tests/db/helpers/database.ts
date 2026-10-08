/**
 * Shared set-up for the suites in tests/db that run SQL against a real
 * PostgreSQL. They need a server they may create and drop a database on,
 * given as RLS_DATABASE_URL (CI's "Tenant RLS (Postgres)" job, or locally a
 * throwaway server on a spare port), and are skipped without it.
 *
 * Each suite makes, uses and drops its own database, named by the suite. The
 * role minishift_tenant (migration 016) is cluster-wide, so the suites run
 * one after another: `npm run test:db` in server/ does that (--runInBand).
 */
import pg from 'pg';

const SERVER_URL = process.env.RLS_DATABASE_URL;

/** `describe` when a database is available, `describe.skip` when not. */
export const describeWithDb = SERVER_URL ? describe : describe.skip;

// The CI job that exists to run these suites sets RLS_REQUIRED, so a missing
// or misspelt URL fails there instead of passing as a row of skips.
if (process.env.RLS_REQUIRED === '1' && !SERVER_URL) {
  throw new Error('RLS_REQUIRED is set but RLS_DATABASE_URL is not.');
}

export interface TestDatabase {
  /** A pool on the suite's own database, connected as the server's user. */
  pool: pg.Pool;
  /** Applies db/init.sql and db/migrations with the real boot runner. */
  migrate: () => Promise<void>;
  /** Closes the pool and drops the database. */
  drop: () => Promise<void>;
}

function databaseUrl(name: string): string {
  const url = new URL(SERVER_URL as string);
  url.pathname = `/${name}`;
  return url.toString();
}

/** Runs `load` with src/utils/database replaced by a pool on this database. */
export async function loadWithPool<T>(
  pool: pg.Pool,
  load: () => Promise<T>,
): Promise<T> {
  let loaded: T | undefined;
  await jest.isolateModulesAsync(async () => {
    jest.doMock('../../../src/utils/database', () => ({ pool }));
    loaded = await load();
  });
  return loaded as T;
}

/**
 * A fresh, empty database. Call `migrate` on the result to build the schema.
 * `name` becomes a SQL identifier, so keep it to lower-case letters and
 * underscores.
 */
export async function createTestDatabase(name: string): Promise<TestDatabase> {
  if (!/^[a-z_]+$/.test(name)) throw new Error(`bad database name: ${name}`);
  const admin = new pg.Client({ connectionString: SERVER_URL });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  const pool = new pg.Pool({ connectionString: databaseUrl(name), max: 4 });

  return {
    pool,
    migrate: async () => {
      const migrate = await loadWithPool(
        pool,
        () => import('../../../src/utils/migrate'),
      );
      const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});
      try {
        await migrate.runMigrations();
      } finally {
        quiet.mockRestore();
      }
    },
    drop: async () => {
      await pool.end();
      await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await admin.end();
    },
  };
}
