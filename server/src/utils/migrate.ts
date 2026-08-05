import fs from 'fs';
import path from 'path';
import { pool } from './database';

// Applies db/init.sql followed by db/migrations/*.sql in filename order, once
// each, tracked in schema_migrations.
//
// This exists because nothing else creates the schema outside a first-run
// docker volume: docker-compose only mounts init.sql into the Postgres
// entrypoint (which is skipped when the volume already exists), and the
// managed-database deploy has no migration step at all. Running on boot makes
// dev, compose and production converge on the same schema.
//
// Every statement in these files is written to be idempotent
// (CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS), so re-running a
// file is harmless; schema_migrations exists to keep boots fast and to make
// what has been applied inspectable.

/** Candidate roots for db/, covering ts-node-dev, dist builds and containers. */
const DB_DIR_CANDIDATES = [
  path.resolve(__dirname, '../../../db'),
  path.resolve(__dirname, '../../../../db'),
  path.resolve(process.cwd(), 'db'),
  path.resolve(process.cwd(), '../db'),
];

interface MigrationFile {
  name: string;
  sql: string;
}

const findDbDir = (): string | null =>
  DB_DIR_CANDIDATES.find((dir) => fs.existsSync(path.join(dir, 'init.sql'))) ??
  null;

const collectFiles = (dbDir: string): MigrationFile[] => {
  const files: MigrationFile[] = [
    {
      name: 'init.sql',
      sql: fs.readFileSync(path.join(dbDir, 'init.sql'), 'utf8'),
    },
  ];

  const migrationsDir = path.join(dbDir, 'migrations');
  if (fs.existsSync(migrationsDir)) {
    const names = fs
      .readdirSync(migrationsDir)
      .filter((n) => n.endsWith('.sql'))
      .sort();
    for (const name of names) {
      files.push({
        name,
        sql: fs.readFileSync(path.join(migrationsDir, name), 'utf8'),
      });
    }
  }

  return files;
};

export async function runMigrations(): Promise<void> {
  const dbDir = findDbDir();
  if (!dbDir) {
    console.warn(
      '[migrate] db/ not found next to the server build; skipping schema sync.',
    );
    return;
  }

  const client = await pool.connect();
  try {
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name       TEXT PRIMARY KEY,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );

    const { rows } = await client.query<{ name: string }>(
      'SELECT name FROM schema_migrations',
    );
    const applied = new Set(rows.map((r) => r.name));

    for (const file of collectFiles(dbDir)) {
      if (applied.has(file.name)) continue;
      console.log(`[migrate] applying ${file.name}`);
      // Each file runs in its own transaction so a failure leaves the
      // preceding migrations committed and the failing one fully rolled back.
      try {
        await client.query('BEGIN');
        await client.query(file.sql);
        await client.query(
          'INSERT INTO schema_migrations (name) VALUES ($1) ON CONFLICT DO NOTHING',
          [file.name],
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }
  } finally {
    client.release();
  }
}
