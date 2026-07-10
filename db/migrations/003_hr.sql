-- ============================================================
-- 003_hr.sql — M3 HR module schema (idempotent).
-- Adds the HR tables (policies, acknowledgements, documents,
-- onboarding/offboarding tasks, screenings) and a 1:1
-- profile_extensions table. Apply to an existing volume with:
--   docker compose exec -T postgres psql -U minishift -d minishift \
--     < db/migrations/003_hr.sql
-- Every statement is IF NOT EXISTS / idempotent. Mirrors the
-- spec in docs/ARCHITECTURE.md §2 (003) and docs/HR_MODULE.md.
-- Tenancy is enforced in app code (company_id on every row); no RLS.
-- ============================================================

-- 1:1 extension of profiles for HR-only fields.
CREATE TABLE IF NOT EXISTS profile_extensions (
  profile_id          UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  company_id          UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  emergency_contact   JSONB DEFAULT '{}'::jsonb,
  certifications       JSONB DEFAULT '[]'::jsonb,
  employment_history  JSONB DEFAULT '[]'::jsonb,
  start_date          DATE,
  end_date            DATE,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_profile_extensions_company ON profile_extensions(company_id);

CREATE TABLE IF NOT EXISTS policies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  body          TEXT NOT NULL,
  version       INTEGER NOT NULL DEFAULT 1,
  published_at  TIMESTAMPTZ,
  superseded_by UUID REFERENCES policies(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_policies_company ON policies(company_id);

CREATE TABLE IF NOT EXISTS policy_acknowledgements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id        UUID NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  profile_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id       UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  policy_version   INTEGER NOT NULL,
  acknowledged_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (policy_id, profile_id, policy_version)
);
CREATE INDEX IF NOT EXISTS idx_policy_acknowledgements_profile ON policy_acknowledgements(profile_id);
CREATE INDEX IF NOT EXISTS idx_policy_acknowledgements_company ON policy_acknowledgements(company_id);

CREATE TABLE IF NOT EXISTS employee_documents (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  type          TEXT NOT NULL DEFAULT 'other'
                 CHECK (type IN ('contract', 'id', 'cert', 'other')),
  storage_path  TEXT,
  uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_employee_documents_profile ON employee_documents(profile_id);
CREATE INDEX IF NOT EXISTS idx_employee_documents_company ON employee_documents(company_id);

CREATE TABLE IF NOT EXISTS onboarding_tasks (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  profile_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  kind          TEXT NOT NULL DEFAULT 'task',
  status        TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'in_progress', 'done', 'skipped')),
  due_at        TIMESTAMPTZ,
  completed_at   TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_onboarding_tasks_profile ON onboarding_tasks(profile_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_tasks_company ON onboarding_tasks(company_id);

CREATE TABLE IF NOT EXISTS offboarding_tasks (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  profile_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  kind          TEXT NOT NULL DEFAULT 'task',
  status        TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'in_progress', 'done', 'skipped')),
  completed_at   TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_offboarding_tasks_profile ON offboarding_tasks(profile_id);
CREATE INDEX IF NOT EXISTS idx_offboarding_tasks_company ON offboarding_tasks(company_id);

CREATE TABLE IF NOT EXISTS screenings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id   UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  kind          TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'in_progress', 'complete', 'failed')),
  provider_ref  TEXT,
  result        TEXT,
  completed_at   TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_screenings_profile ON screenings(profile_id);
CREATE INDEX IF NOT EXISTS idx_screenings_company ON screenings(company_id);