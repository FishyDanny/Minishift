-- ============================================================
-- Minishift Database Migration
-- Generated from codebase analysis on 2026-03-24
-- Run this against your Supabase SQL Editor
-- ============================================================

-- =====================
-- 1. COMPANIES
-- =====================
CREATE TABLE IF NOT EXISTS companies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================
-- 2. PROFILES (extends Supabase auth.users)
-- =====================
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name    TEXT,
  last_name     TEXT,
  email         TEXT,
  role          TEXT NOT NULL DEFAULT 'employee'
                CHECK (role IN ('employee', 'team_leader', 'manager', 'admin')),
  employment_type TEXT DEFAULT 'casual'
                CHECK (employment_type IN ('casual', 'part-time', 'full-time')),
  company_id    UUID REFERENCES companies(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-create a profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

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
  used_by     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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
  created_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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
  created_by            UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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
  created_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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
-- INDEXES for performance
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

-- =====================
-- ROW LEVEL SECURITY
-- =====================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE rosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE availabilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_shifts ENABLE ROW LEVEL SECURITY;

-- Service role bypass (your backend uses service_role key)
CREATE POLICY "Service role full access" ON profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON companies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON codes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON shifts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON rosters FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON availabilities FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON trades FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON shift_bids FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON templates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON template_roster FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON template_shifts FOR ALL USING (true) WITH CHECK (true);
