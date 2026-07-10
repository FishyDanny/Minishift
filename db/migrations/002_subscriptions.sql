-- ============================================================
-- 002_subscriptions.sql — M1 billing schema (idempotent).
-- Applies the same columns + table that db/init.sql creates on
-- fresh boots, so an EXISTING local Postgres volume can be migrated
-- in place without wiping data:
--   docker compose exec -T postgres psql -U minishift -d minishift \
--     < db/migrations/002_subscriptions.sql
-- (db/init.sql is the only file auto-loaded on first boot; the
-- migrations dir is applied manually to existing volumes.)
-- Every statement is IF NOT EXISTS / idempotent, so re-running is safe.
-- ============================================================

ALTER TABLE companies ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS plan TEXT
  CHECK (plan IN ('trial', 'small', 'pro', 'premium', 'canceled'));
ALTER TABLE companies ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS subscription_status TEXT;

CREATE TABLE IF NOT EXISTS subscription_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id    TEXT NOT NULL UNIQUE,
  company_id  UUID REFERENCES companies(id) ON DELETE CASCADE,
  event_type  TEXT,
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subscription_events_company ON subscription_events(company_id);