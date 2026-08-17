-- 009: publishing a roster, and marking sample data as sample.
--
-- Publishing was a client-only gesture. The modal closed and a toast claimed
-- "Roster published. Staff notified." — nothing reached the server, so a
-- published week was indistinguishable from a draft on the next load, and
-- there was no activation event for the getting-started checklist to read.
--
-- published_at is that event. docs/GTM.md §6 names publishing a roster as the
-- moment a trial has actually delivered what the owner came for, and the
-- metric that correlates most with conversion; it cannot be measured while it
-- lives only in component state.
--
-- is_sample marks rows created by the in-product sample week, so a venue can
-- clear the demonstration data without touching the staff, availability and
-- shifts they entered themselves. Defaulting to false leaves every existing
-- row real, which is the safe direction: the clear-out only ever removes rows
-- something deliberately marked.

ALTER TABLE rosters
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE shifts
  ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE availabilities
  ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT false;

-- The checklist asks "has this company ever published?" on every dashboard
-- load, and the sample clear-out filters by company. Both read company_id
-- first.
CREATE INDEX IF NOT EXISTS idx_rosters_company_published
  ON rosters (company_id, published_at);

CREATE INDEX IF NOT EXISTS idx_profiles_company_sample
  ON profiles (company_id, is_sample);
