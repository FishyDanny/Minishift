-- ============================================================
-- 020_shift_company_time_index.sql - an index for the manager analytics
-- dashboard (#8). Idempotent. Reverse with
-- db/rollback/020_shift_company_time_index.sql.
--
-- The dashboard reads every shift a company has in a date range (up to 26
-- weeks). shifts is indexed by company_id and by time_start separately, and a
-- range on one company is the shape this serves in a single index. No new
-- table, so there is no policy to add. CREATE INDEX takes a short write lock
-- on shifts; at the size of a small venue's roster that is milliseconds.
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_shifts_company_time
  ON shifts (company_id, time_start);
