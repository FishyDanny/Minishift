-- ============================================================
-- 018_shift_audit_events.sql - an append-only record of what happened to
-- shifts, trades, bids and published weeks (#4). Idempotent. Reverse with
-- db/rollback/018_shift_audit_events.sql.
--
-- Who created, edited, assigned, unassigned or deleted a shift, who decided a
-- trade, who bid, and who published which week. A row is never changed or
-- removed, except by the retention purge (see the guard below).
--
-- Rows must outlive what they describe, so there are NO foreign keys to
-- shifts, trades or rosters (a deleted shift leaves its history behind;
-- shifts cascade into trades and bids, and this table must not). People are
-- referenced with ON DELETE SET NULL and their names are copied onto the row
-- (actor_label, subject_label), as roster_publish_receipts copies the
-- publisher's name, so the record still reads after someone leaves.
-- company_id cascades, so closing a workspace removes its history; that
-- delete has to be allowed through the guard (docs/DEPLOY.md).
-- ============================================================

CREATE TABLE IF NOT EXISTS shift_audit_events (
  id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id           UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  occurred_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  event_type           TEXT NOT NULL,
  actor_kind           TEXT NOT NULL
                       CHECK (actor_kind IN ('user', 'api_key', 'solver', 'system')),
  actor_id             UUID REFERENCES profiles(id) ON DELETE SET NULL,
  -- A person's name, an API key's label, "Auto-scheduler" or "System".
  actor_label          TEXT NOT NULL,
  subject_employee_id  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  subject_label        TEXT,
  shift_id             BIGINT,
  roster_id            BIGINT,
  trade_id             UUID,
  detail               JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- The audit page reads newest first within a company; the filters narrow by
-- shift or person.
CREATE INDEX IF NOT EXISTS idx_shift_audit_company_time
  ON shift_audit_events (company_id, occurred_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_shift_audit_company_shift
  ON shift_audit_events (company_id, shift_id) WHERE shift_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_shift_audit_company_subject
  ON shift_audit_events (company_id, subject_employee_id)
  WHERE subject_employee_id IS NOT NULL;

-- Append-only, for every role including the owner the app connects as today.
-- UPDATE and TRUNCATE are always refused. DELETE is refused unless the
-- transaction has set minishift.audit_purge to 'on', which only the
-- retention job (and a workspace deletion) does.
--
-- One UPDATE is let through: when a person's profile row is deleted, the two
-- ON DELETE SET NULL foreign keys clear actor_id and subject_employee_id, and
-- Postgres carries that out as an UPDATE issued from inside its own trigger
-- (pg_trigger_depth() is 2 there, 1 for a statement a client sends). Without
-- this, no profile named on an event could ever be removed. Only those two
-- columns may change, only to NULL, and the copied names stay.
CREATE OR REPLACE FUNCTION shift_audit_events_guard() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE'
     AND current_setting('minishift.audit_purge', true) = 'on' THEN
    RETURN OLD;
  END IF;
  IF TG_OP = 'UPDATE' AND pg_trigger_depth() > 1 THEN
    IF (NEW.actor_id IS NULL OR NEW.actor_id IS NOT DISTINCT FROM OLD.actor_id)
       AND (NEW.subject_employee_id IS NULL
            OR NEW.subject_employee_id IS NOT DISTINCT FROM OLD.subject_employee_id)
       AND NEW.id = OLD.id
       AND NEW.company_id = OLD.company_id
       AND NEW.occurred_at = OLD.occurred_at
       AND NEW.event_type = OLD.event_type
       AND NEW.actor_kind = OLD.actor_kind
       AND NEW.actor_label = OLD.actor_label
       AND NEW.subject_label IS NOT DISTINCT FROM OLD.subject_label
       AND NEW.shift_id IS NOT DISTINCT FROM OLD.shift_id
       AND NEW.roster_id IS NOT DISTINCT FROM OLD.roster_id
       AND NEW.trade_id IS NOT DISTINCT FROM OLD.trade_id
       AND NEW.detail = OLD.detail THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'shift_audit_events is append-only (% refused)', TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

DROP TRIGGER IF EXISTS shift_audit_events_no_update ON shift_audit_events;
CREATE TRIGGER shift_audit_events_no_update
  BEFORE UPDATE ON shift_audit_events
  FOR EACH ROW EXECUTE FUNCTION shift_audit_events_guard();

DROP TRIGGER IF EXISTS shift_audit_events_no_delete ON shift_audit_events;
CREATE TRIGGER shift_audit_events_no_delete
  BEFORE DELETE ON shift_audit_events
  FOR EACH ROW EXECUTE FUNCTION shift_audit_events_guard();

DROP TRIGGER IF EXISTS shift_audit_events_no_truncate ON shift_audit_events;
CREATE TRIGGER shift_audit_events_no_truncate
  BEFORE TRUNCATE ON shift_audit_events
  FOR EACH STATEMENT EXECUTE FUNCTION shift_audit_events_guard();

-- Once the app runs as minishift_tenant (docs/HARDENING.md), that role may
-- add and read events but not change or remove them, whatever it sets.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'minishift_tenant') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON shift_audit_events FROM minishift_tenant;
  END IF;
END $$;

-- Same policy as 016_tenant_rls.sql: reads and writes see only the
-- transaction's company (app.company_id), and an unset company sees nothing.
ALTER TABLE shift_audit_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON shift_audit_events;
CREATE POLICY tenant_isolation ON shift_audit_events
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());
