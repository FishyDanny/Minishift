import pg from 'pg';
import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

// PostgREST/Supabase returned BIGINT identity columns as JSON numbers.
// pg returns int8 as strings by default (to avoid precision loss).
// Our id columns are small, so parse int8 -> number to keep the existing
// controller/frontend contract (which expects numeric ids).
const { types } = pg;
types.setTypeParser(types.builtins.INT8, (value: string) => Number(value));

// Build the connection string from either DATABASE_URL or the
// individual POSTGRES_* vars.
const connectionString =
  process.env.DATABASE_URL ||
  `postgresql://${process.env.POSTGRES_USER || 'minishift'}:${process.env.POSTGRES_PASSWORD || 'minishift'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5432'}/${process.env.POSTGRES_DB || 'minishift'}`;

export const pool = new pg.Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export const redis = new Redis(
  process.env.REDIS_URL || 'redis://localhost:6379',
  {
    maxRetriesPerRequest: 3,
    lazyConnect: false,
    // Don't crash the boot if Redis is briefly unavailable during startup;
    // auth requests will surface a clear 503 instead.
    retryStrategy: (times) => Math.min(times * 200, 2000),
  },
);
