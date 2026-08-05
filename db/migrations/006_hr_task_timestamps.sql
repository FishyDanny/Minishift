-- 006: created_at for HR task tables.
--
-- onboarding_tasks and offboarding_tasks were created in 003_hr.sql without a
-- created_at column, but the HR repository orders both by it
-- (hr.repository.ts: getOnboardingTasks / getOffboardingTasks). Without this
-- the onboarding portal fails with `column "created_at" does not exist`.
-- Every other table in the schema carries the same audit column.

ALTER TABLE onboarding_tasks
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE offboarding_tasks
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
