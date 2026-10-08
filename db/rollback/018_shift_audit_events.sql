-- ============================================================
-- Rollback for db/migrations/018_shift_audit_events.sql (#4).
--
-- Not applied by the boot runner, which reads only db/init.sql and
-- db/migrations/*.sql. Run it by hand:
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f db/rollback/018_shift_audit_events.sql
--
-- It drops the table and the whole audit history in it, with its triggers,
-- guard function, policy and indexes, and deletes the schema_migrations row
-- so the next boot would apply 018 again. Dropping a table is not a DELETE
-- or a TRUNCATE, so the append-only guard does not stand in the way. Safe on
-- a database where 018 never ran, and safe to run twice.
-- ============================================================

DROP TABLE IF EXISTS shift_audit_events;
DROP FUNCTION IF EXISTS shift_audit_events_guard();

DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    DELETE FROM schema_migrations WHERE name = '018_shift_audit_events.sql';
  END IF;
END $$;
