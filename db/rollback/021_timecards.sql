-- ============================================================
-- Rollback for db/migrations/021_timecards.sql (#9).
--
-- Not applied by the boot runner. Run it by hand:
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f db/rollback/021_timecards.sql
--
-- It drops the three tables and every timecard, event and export in them (these
-- are employment records: take a pg_dump first), the guard functions, and the
-- rounding column, and deletes the schema_migrations row so the next boot
-- would apply 021 again. Safe on a database where 021 never ran, and twice.
-- ============================================================

DROP TABLE IF EXISTS timecard_exports;
DROP TABLE IF EXISTS timecard_events;
DROP TABLE IF EXISTS timecards;
DROP FUNCTION IF EXISTS timecards_guard();
DROP FUNCTION IF EXISTS timecard_events_guard();
ALTER TABLE company_settings DROP COLUMN IF EXISTS timecard_rounding_minutes;

DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    DELETE FROM schema_migrations WHERE name = '021_timecards.sql';
  END IF;
END $$;
