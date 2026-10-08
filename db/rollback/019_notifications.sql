-- ============================================================
-- Rollback for db/migrations/019_notifications.sql (#2).
--
-- Not applied by the boot runner, which reads only db/init.sql and
-- db/migrations/*.sql. Run it by hand:
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f db/rollback/019_notifications.sql
--
-- It drops the table and every notification in it, with its policy and
-- indexes, and deletes the schema_migrations row so the next boot would apply
-- 019 again. Safe on a database where 019 never ran, and safe to run twice.
-- ============================================================

DROP TABLE IF EXISTS notifications;

DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    DELETE FROM schema_migrations WHERE name = '019_notifications.sql';
  END IF;
END $$;
