-- ============================================================
-- Minishift local Postgres init schema.
-- Derived from supabase/migrations/001_initial_schema.sql, adapted
-- for standalone Postgres + a custom JWT/Redis auth layer:
--   - auth.users is gone; profiles is the single identity table and
--     now carries password_hash + a UNIQUE NOT NULL email.
--   - The handle_new_user() trigger is gone; AuthService.register
--     creates the profile row directly.
--   - RLS policies are dropped (the backend connects as a service
--     role, mirroring the original service_role bypass).
--   - created_by / used_by FKs now target profiles(id) (they used to
--     target auth.users(id), which held the same UUID as profiles.id).
-- Loaded automatically by the postgres container on first boot via
-- /docker-entrypoint-initdb.d/init.sql.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================
-- 1. COMPANIES
-- =====================
CREATE TABLE IF NOT EXISTS companies (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 TEXT NOT NULL,
  -- Billing / SaaS (M1). plan is NULL for companies created before billing
  -- shipped — requireActiveSubscription treats NULL as active (grandfathered).
  stripe_customer_id   TEXT,
  plan                 TEXT CHECK (plan IN ('trial', 'small', 'pro', 'premium', 'canceled')),
  trial_ends_at        TIMESTAMPTZ,
  subscription_status  TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 1b. SUBSCRIPTION EVENTS (Stripe webhook idempotency log, M1)
-- =====================
CREATE TABLE IF NOT EXISTS subscription_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id    TEXT NOT NULL UNIQUE, -- Stripe event id; replays are no-ops
  company_id  UUID REFERENCES companies(id) ON DELETE CASCADE,
  event_type  TEXT,
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subscription_events_company ON subscription_events(company_id);

-- =====================
-- 2. PROFILES (identity + display fields)
-- =====================
CREATE TABLE IF NOT EXISTS profiles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  first_name      TEXT,
  last_name       TEXT,
  role            TEXT NOT NULL DEFAULT 'employee'
                  CHECK (role IN ('employee', 'team_leader', 'manager', 'admin')),
  employment_type TEXT DEFAULT 'casual'
                  CHECK (employment_type IN ('casual', 'part-time', 'full-time')),
  company_id      UUID REFERENCES companies(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 3. INVITE CODES
-- =====================
CREATE TABLE IF NOT EXISTS codes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,
  company_id  UUID REFERENCES companies(id) ON DELETE CASCADE,
  role        TEXT CHECK (role IN ('employee', 'team_leader', 'manager', 'admin')),
  is_valid    BOOLEAN NOT NULL DEFAULT true,
  expires_at  TIMESTAMPTZ,
  used_by     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 4. ROSTERS
-- =====================
CREATE TABLE IF NOT EXISTS rosters (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  date        DATE NOT NULL,
  roster_name TEXT NOT NULL,
  shifts      JSONB DEFAULT '[]'::jsonb,
  assigned    INTEGER DEFAULT 0,
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 5. SHIFTS
-- =====================
CREATE TABLE IF NOT EXISTS shifts (
  id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  employee_id           UUID REFERENCES profiles(id) ON DELETE SET NULL,
  company_id            UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  roster_id             BIGINT REFERENCES rosters(id) ON DELETE SET NULL,
  time_start            TIMESTAMPTZ NOT NULL,
  time_end              TIMESTAMPTZ NOT NULL,
  location              TEXT,
  role_tag              TEXT NOT NULL DEFAULT 'employee'
                        CHECK (role_tag IN ('employee', 'team_leader', 'manager', 'admin')),
  status                TEXT NOT NULL DEFAULT 'scheduled'
                        CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled')),
  date                  DATE,
  is_trading            BOOLEAN NOT NULL DEFAULT false,
  is_overnight          BOOLEAN NOT NULL DEFAULT false,
  previous_shift_owner  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_by            UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 6. AVAILABILITIES
-- =====================
CREATE TABLE IF NOT EXISTS availabilities (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id    UUID REFERENCES companies(id) ON DELETE CASCADE,
  start         TIMESTAMPTZ NOT NULL,
  "end"         TIMESTAMPTZ NOT NULL,
  full_day      BOOLEAN NOT NULL DEFAULT false,
  repeat        TEXT NOT NULL DEFAULT 'None'
                CHECK (repeat IN ('None', 'Daily', 'Weekly', 'Fortnightly', 'Monthly', 'Weekday', 'Weekend')),
  repeat_end    TIMESTAMPTZ,
  parent_id     UUID REFERENCES availabilities(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 7. TRADES
-- =====================
CREATE TABLE IF NOT EXISTS trades (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  posted_shift_id       BIGINT NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  offered_shift_id      BIGINT REFERENCES shifts(id) ON DELETE SET NULL,
  company_id            UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  shift_owner_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  offering_employee_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  notes                 TEXT,
  owner_review_status   TEXT NOT NULL DEFAULT 'pending'
                        CHECK (owner_review_status IN ('pending', 'accepted', 'rejected')),
  manager_review_status TEXT DEFAULT 'pending'
                        CHECK (manager_review_status IN ('pending', 'approved', 'rejected', 'cancelled', 'withdrawn')),
  reviewed_by           UUID REFERENCES profiles(id) ON DELETE SET NULL,
  rejection_reason      TEXT,
  shift_start_date      TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 8. SHIFT BIDS
-- =====================
CREATE TABLE IF NOT EXISTS shift_bids (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id    BIGINT NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  bidder_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shift_id, bidder_id)
);

-- =====================
-- 9. SHIFT BID COUNTS (View)
-- =====================
CREATE OR REPLACE VIEW shift_bid_counts AS
SELECT
  shift_id,
  COUNT(*)::INTEGER AS bid_count
FROM shift_bids
GROUP BY shift_id;

-- =====================
-- 10. TEMPLATES
-- =====================
CREATE TABLE IF NOT EXISTS templates (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  template_name   TEXT NOT NULL,
  template_status TEXT NOT NULL DEFAULT 'draft',
  rosters         JSONB DEFAULT '[]'::jsonb,
  created_by      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 11. TEMPLATE ROSTERS
-- =====================
CREATE TABLE IF NOT EXISTS template_roster (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  roster_name TEXT NOT NULL,
  shifts      JSONB DEFAULT '[]'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 12. TEMPLATE SHIFTS
-- =====================
CREATE TABLE IF NOT EXISTS template_shifts (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role        TEXT NOT NULL DEFAULT 'employee',
  time_start  TEXT NOT NULL,
  time_stop   TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 13. API KEYS (headless/agent access)
-- =====================
CREATE TABLE IF NOT EXISTS api_keys (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  key_hash        TEXT NOT NULL,
  key_prefix      TEXT NOT NULL,
  label           TEXT,
  scope_role      TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  last_used_at    TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- INDEXES
-- =====================
CREATE INDEX IF NOT EXISTS idx_shifts_employee_id ON shifts(employee_id);
CREATE INDEX IF NOT EXISTS idx_shifts_company_id ON shifts(company_id);
CREATE INDEX IF NOT EXISTS idx_shifts_roster_id ON shifts(roster_id);
CREATE INDEX IF NOT EXISTS idx_shifts_time_start ON shifts(time_start);
CREATE INDEX IF NOT EXISTS idx_shifts_status ON shifts(status);
CREATE INDEX IF NOT EXISTS idx_shifts_is_trading ON shifts(is_trading);
CREATE INDEX IF NOT EXISTS idx_availabilities_employee_id ON availabilities(employee_id);
CREATE INDEX IF NOT EXISTS idx_availabilities_start ON availabilities(start);
CREATE INDEX IF NOT EXISTS idx_trades_posted_shift_id ON trades(posted_shift_id);
CREATE INDEX IF NOT EXISTS idx_trades_company_id ON trades(company_id);
CREATE INDEX IF NOT EXISTS idx_shift_bids_shift_id ON shift_bids(shift_id);
CREATE INDEX IF NOT EXISTS idx_shift_bids_bidder_id ON shift_bids(bidder_id);
CREATE INDEX IF NOT EXISTS idx_profiles_company_id ON profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_rosters_date_company ON rosters(date, company_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_company ON api_keys(company_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_prefix ON api_keys(key_prefix);

-- =====================
-- GRANTS
-- =====================
-- The backend connects as POSTGRES_USER; grant full access on the
-- public schema. The app enforces tenancy in SQL; migrations/016 adds
-- RLS policies as a second layer, which bind only non-owner roles.
GRANT ALL ON SCHEMA public TO PUBLIC;
GRANT ALL ON ALL TABLES IN SCHEMA public TO PUBLIC;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO PUBLIC;

-- =====================
-- SEED
-- =====================
INSERT INTO public.companies (name)
VALUES ('Brew & Co Cafe')
ON CONFLICT DO NOTHING;