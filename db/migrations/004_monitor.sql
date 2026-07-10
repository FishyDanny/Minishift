-- ============================================================
-- 004_monitor.sql — M4 Monitor module schema (idempotent).
-- Consent-first, shift-bounded activity monitoring for remote
-- staff. Apply to an existing volume with:
--   docker compose exec -T postgres psql -U minishift -d minishift \
--     < db/migrations/004_monitor.sql
-- Mirrors docs/ARCHITECTURE.md §2 (004) and docs/MONITOR_MODULE.md.
-- Tenancy is enforced in app code (company_id on every row); no RLS.
-- Capture is gated by a monitor_consents row AND bounded to a
-- scheduled shift — see docs/MONITOR_MODULE.md for the compliance
-- contract (Privacy Act 1988; state Surveillance Devices Acts).
-- ============================================================

CREATE TABLE IF NOT EXISTS monitor_consents (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id     UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  consented_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  policy_version  INTEGER NOT NULL,
  agent_id        TEXT NOT NULL,
  revoked_at      TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_monitor_consents_profile ON monitor_consents(profile_id);
CREATE INDEX IF NOT EXISTS idx_monitor_consents_company ON monitor_consents(company_id);

CREATE TABLE IF NOT EXISTS blocklists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  pattern     TEXT NOT NULL,
  category    TEXT,
  severity    TEXT NOT NULL DEFAULT 'medium'
               CHECK (severity IN ('low', 'medium', 'high')),
  created_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_blocklists_company ON blocklists(company_id);

CREATE TABLE IF NOT EXISTS activity_events (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id          UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  shift_id            BIGINT REFERENCES shifts(id) ON DELETE SET NULL,
  ts                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  active_window_title TEXT,
  active_url          TEXT,
  duration_ms         INTEGER NOT NULL DEFAULT 0,
  idle_ms             INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_activity_events_profile_ts ON activity_events(profile_id, ts);
CREATE INDEX IF NOT EXISTS idx_activity_events_company_ts ON activity_events(company_id, ts);
CREATE INDEX IF NOT EXISTS idx_activity_events_shift ON activity_events(shift_id);

CREATE TABLE IF NOT EXISTS flagged_sites (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id        UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  activity_event_id UUID REFERENCES activity_events(id) ON DELETE CASCADE,
  blocklist_id      UUID REFERENCES blocklists(id) ON DELETE SET NULL,
  ts                TIMESTAMPTZ NOT NULL DEFAULT now(),
  severity          TEXT NOT NULL DEFAULT 'medium'
                     CHECK (severity IN ('low', 'medium', 'high'))
);
CREATE INDEX IF NOT EXISTS idx_flagged_sites_company_ts ON flagged_sites(company_id, ts);
CREATE INDEX IF NOT EXISTS idx_flagged_sites_profile ON flagged_sites(profile_id);

CREATE TABLE IF NOT EXISTS screenshots (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id        UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  activity_event_id UUID REFERENCES activity_events(id) ON DELETE SET NULL,
  storage_path      TEXT,
  ts                TIMESTAMPTZ NOT NULL DEFAULT now(),
  retention_until    TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_screenshots_profile_ts ON screenshots(profile_id, ts);
CREATE INDEX IF NOT EXISTS idx_screenshots_retention ON screenshots(retention_until);
CREATE INDEX IF NOT EXISTS idx_screenshots_company_ts ON screenshots(company_id, ts);

CREATE TABLE IF NOT EXISTS productivity_scores (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id     UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  shift_id       BIGINT REFERENCES shifts(id) ON DELETE CASCADE,
  active_ms      INTEGER NOT NULL DEFAULT 0,
  idle_ms        INTEGER NOT NULL DEFAULT 0,
  flagged_count  INTEGER NOT NULL DEFAULT 0,
  score          NUMERIC(5,2),
  computed_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_productivity_scores_shift ON productivity_scores(shift_id);
CREATE INDEX IF NOT EXISTS idx_productivity_scores_company ON productivity_scores(company_id);

CREATE TABLE IF NOT EXISTS monitor_retention_settings (
  company_id                UUID PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  activity_retention_days   INTEGER NOT NULL DEFAULT 90,
  screenshot_retention_days INTEGER NOT NULL DEFAULT 14
);