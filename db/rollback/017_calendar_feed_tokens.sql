-- ============================================================
-- Rollback for db/migrations/017_calendar_feed_tokens.sql (#5).
--
-- Not applied by the boot runner, which reads only db/init.sql and
-- db/migrations/*.sql. Run it by hand:
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f db/rollback/017_calendar_feed_tokens.sql
--
-- It drops the table and every feed secret in it (people then have to
-- create their feed link again), with its policy and indexes, and deletes
-- the schema_migrations row so the next boot would apply 017 again. Safe on
-- a database where 017 never ran, and safe to run twice.
-- ============================================================

DROP TABLE IF EXISTS calendar_feed_tokens;

DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    DELETE FROM schema_migrations WHERE name = '017_calendar_feed_tokens.sql';
  END IF;
END $$;
