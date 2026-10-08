-- ============================================================
-- Rollback for db/migrations/020_shift_company_time_index.sql (#8).
--
-- Not applied by the boot runner. Run it by hand:
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f db/rollback/020_shift_company_time_index.sql
--
-- It drops the index (queries get slower, nothing breaks) and deletes the
-- schema_migrations row so the next boot would apply 020 again. Safe twice.
-- ============================================================

DROP INDEX IF EXISTS idx_shifts_company_time;

DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    DELETE FROM schema_migrations WHERE name = '020_shift_company_time_index.sql';
  END IF;
END $$;
