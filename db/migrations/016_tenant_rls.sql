-- ============================================================
-- 016_tenant_rls.sql - Postgres row-level security as a second
-- tenancy layer (#89). Idempotent. Reverse with
-- db/rollback/016_tenant_rls.sql.
--
-- Tenancy is enforced in the app's SQL: every query carries
-- `company_id = <the session's company>`. This adds the same rule
-- inside Postgres, so a query that forgets its filter still cannot
-- read or write another company's rows -- once the app connects
-- through the role below.
--
-- It changes nothing for the app as it runs today, by design:
--   - Policies bind only roles that are subject to RLS. The app's
--     database user owns these tables (it created them) and on the
--     self-hosted stack is also the superuser, and both bypass RLS.
--     FORCE ROW LEVEL SECURITY is deliberately not set.
--   - Every table keeps its grants, with one exception: schema_migrations
--     (the runner's bookkeeping, not tenant data) is revoked from PUBLIC,
--     so only its owner and superusers can touch it. The app's own role
--     is that owner. init.sql's GRANT ALL ... TO PUBLIC otherwise stays,
--     which gives every role TRUNCATE, TRIGGER and CREATE as well. RLS
--     does not police those, so the step that moves the app onto the
--     tenant role must revoke them first (docs/HARDENING.md).
--
-- What it adds:
--   - app_current_company_id(): the tenant a transaction acts for,
--     from the transaction-local setting `app.company_id`. Unset or
--     empty means NULL, which matches no row (fail closed). A value
--     that is not a uuid raises an error rather than matching.
--   - Role minishift_tenant (NOLOGIN, no superuser, no BYPASSRLS):
--     what the app will SET LOCAL ROLE to per request. Created only
--     where the migrating user may create roles; elsewhere it logs a
--     notice and the policies still apply to any non-owner role.
--   - Policy tenant_isolation on every table that has company_id
--     (28 of them) and on companies itself (its id is the tenant):
--     reads see only the current company's rows, and inserts and
--     updates may only write rows for it.
--   - security_invoker on the view shift_bid_counts, so the same
--     policies apply when it is read (PostgreSQL 15 or later).
--   - REVOKE ALL on schema_migrations FROM PUBLIC (see above).
--
-- How the app turns it on (not done here; see docs/HARDENING.md) is
-- per transaction, never per session, because pooled connections
-- are reused across companies:
--   BEGIN;
--   SET LOCAL ROLE minishift_tenant;
--   SELECT set_config('app.company_id', $1, true);
--   ... the request's queries ...
--   COMMIT;
-- ============================================================

CREATE OR REPLACE FUNCTION app_current_company_id() RETURNS uuid
  LANGUAGE sql STABLE
AS $$ SELECT NULLIF(current_setting('app.company_id', true), '')::uuid $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'minishift_tenant') THEN
    CREATE ROLE minishift_tenant NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE '016_tenant_rls: cannot create role minishift_tenant here; the policies still apply to every non-owner role.';
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'minishift_tenant') THEN
    GRANT USAGE ON SCHEMA public TO minishift_tenant;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO minishift_tenant;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO minishift_tenant;
    -- Tables a later migration creates get the same grants. The RLS
    -- test fails if such a table has company_id but no policy.
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO minishift_tenant;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT USAGE, SELECT ON SEQUENCES TO minishift_tenant;
    -- Bookkeeping, not tenant data.
    IF to_regclass('public.schema_migrations') IS NOT NULL THEN
      REVOKE ALL ON schema_migrations FROM minishift_tenant;
    END IF;
  END IF;
END $$;

-- The line above only removes the role's own grant. init.sql's GRANT ALL
-- ... TO PUBLIC also covers schema_migrations (the runner creates it
-- before running init.sql), and privileges add up, so every role could
-- still read and edit the migration history. Close it to PUBLIC. This is
-- outside the role check on purpose: it applies where the role cannot be
-- created too. The owner and superusers are unaffected.
DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    REVOKE ALL ON schema_migrations FROM PUBLIC;
  END IF;
END $$;

DO $$
DECLARE
  t text;
BEGIN
  -- Listed rather than discovered, so a review sees exactly what is
  -- covered. server/tests/db/tenant-rls.test.ts checks that this list
  -- and the tables with a company_id column stay the same.
  FOREACH t IN ARRAY ARRAY[
    -- core
    'profiles', 'codes', 'rosters', 'shifts', 'availabilities',
    'trades', 'shift_bids', 'templates', 'template_roster',
    'template_shifts', 'api_keys', 'company_settings',
    'roster_publish_receipts', 'subscription_events',
    -- HR (003)
    'profile_extensions', 'policies', 'policy_acknowledgements',
    'employee_documents', 'onboarding_tasks', 'offboarding_tasks',
    'screenings',
    -- Monitor (004)
    'monitor_consents', 'blocklists', 'activity_events',
    'flagged_sites', 'screenshots', 'productivity_scores',
    'monitor_retention_settings'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I '
      'USING (company_id = app_current_company_id()) '
      'WITH CHECK (company_id = app_current_company_id())',
      t
    );
  END LOOP;
END $$;

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON companies;
CREATE POLICY tenant_isolation ON companies
  USING (id = app_current_company_id())
  WITH CHECK (id = app_current_company_id());

-- A view reads its tables with its owner's rights, and the owner skips
-- RLS, so shift_bid_counts would show every company's bid counts to the
-- tenant role. security_invoker makes it read with the caller's rights
-- instead. It needs PostgreSQL 15 or later; on an older server the view
-- is left as it was.
DO $$
BEGIN
  IF to_regclass('public.shift_bid_counts') IS NOT NULL
     AND current_setting('server_version_num')::int >= 150000 THEN
    ALTER VIEW shift_bid_counts SET (security_invoker = on);
  END IF;
END $$;
