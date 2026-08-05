-- 007: per-company compliance thresholds.
--
-- The marketing site states the 12h/152h/10h limits are "configurable in
-- Settings", and the auto-scheduler treats them as hard constraints. Storing
-- them per company lets a venue tighten the defaults (an operator may want a
-- 10h daily cap) while the solver keeps refusing to publish a breach.
--
-- Defaults match LABOUR_LAW_CONFIG in the Python scheduler, so a company with
-- no row behaves exactly as before.

CREATE TABLE IF NOT EXISTS company_settings (
  company_id         UUID PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  max_daily_hours    NUMERIC(4,1) NOT NULL DEFAULT 12
                     CHECK (max_daily_hours > 0 AND max_daily_hours <= 24),
  max_monthly_hours  NUMERIC(5,1) NOT NULL DEFAULT 152
                     CHECK (max_monthly_hours > 0 AND max_monthly_hours <= 744),
  min_rest_hours     NUMERIC(4,1) NOT NULL DEFAULT 10
                     CHECK (min_rest_hours >= 0 AND min_rest_hours <= 24),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
