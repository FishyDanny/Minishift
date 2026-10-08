-- ============================================================
-- Rollback for db/migrations/016_tenant_rls.sql (#89).
--
-- Not applied by the boot runner, which reads only db/init.sql and
-- db/migrations/*.sql. Run it by hand, as the same user that ran the
-- migration (the default privileges it removes belong to that user):
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f db/rollback/016_tenant_rls.sql
--
-- -1 runs it as one transaction. It drops the policies, turns RLS
-- off on those tables, removes the role's privileges and the role,
-- puts shift_bid_counts back to running with its owner's rights,
-- grants schema_migrations to PUBLIC again, drops
-- app_current_company_id(), and deletes the schema_migrations row, so
-- the next boot would apply 016 again. Safe on a database
-- where 016 never ran, and safe to run twice. No table data changes.
-- ============================================================

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'codes', 'rosters', 'shifts', 'availabilities',
    'trades', 'shift_bids', 'templates', 'template_roster',
    'template_shifts', 'api_keys', 'company_settings',
    'roster_publish_receipts', 'subscription_events',
    'profile_extensions', 'policies', 'policy_acknowledgements',
    'employee_documents', 'onboarding_tasks', 'offboarding_tasks',
    'screenings',
    'monitor_consents', 'blocklists', 'activity_events',
    'flagged_sites', 'screenshots', 'productivity_scores',
    'monitor_retention_settings',
    'companies'
  ]
  LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
      EXECUTE format('ALTER TABLE %I DISABLE ROW LEVEL SECURITY', t);
    END IF;
  END LOOP;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'minishift_tenant') THEN
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      REVOKE ALL ON TABLES FROM minishift_tenant;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      REVOKE ALL ON SEQUENCES FROM minishift_tenant;
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM minishift_tenant;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM minishift_tenant;
    REVOKE ALL ON SCHEMA public FROM minishift_tenant;
    BEGIN
      DROP ROLE minishift_tenant;
    EXCEPTION WHEN dependent_objects_still_exist THEN
      -- Roles are cluster-wide: another database on this server still
      -- grants it something. Harmless here (NOLOGIN, and nothing in
      -- this database refers to it any more); drop it from there.
      RAISE NOTICE 'minishift_tenant kept: it is still referenced in another database.';
    END;
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.shift_bid_counts') IS NOT NULL
     AND current_setting('server_version_num')::int >= 150000 THEN
    ALTER VIEW shift_bid_counts RESET (security_invoker);
  END IF;
END $$;

-- 016 revoked schema_migrations from PUBLIC; init.sql had granted it.
DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    GRANT ALL ON schema_migrations TO PUBLIC;
  END IF;
END $$;

DROP FUNCTION IF EXISTS app_current_company_id();

DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    DELETE FROM schema_migrations WHERE name = '016_tenant_rls.sql';
  END IF;
END $$;
