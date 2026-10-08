-- ============================================================
-- 021_timecards.sql - clock in and out, approval, and the payroll export
-- (#9). Idempotent. Reverse with db/rollback/021_timecards.sql.
--
-- A timecard records hours WORKED. It never creates or edits a shift, so the
-- compliance gate on the roster (AssignmentComplianceService) is untouched;
-- worked time that breaches a limit is FLAGGED on the card, never refused,
-- because refusing a clock-out would hide hours really worked.
--
-- Integrity, in the database as well as the service:
--   - recorded_clock_in_at / recorded_clock_out_at are the raw punches, set
--     by the server's clock and never changed; clock_in_at / clock_out_at are
--     the working values a manager may correct, with a reason, each edit kept
--     in timecard_events (append-only).
--   - one open timecard per person.
--   - no foreign keys to shifts (a deleted shift must not take its hours with
--     it); people are ON DELETE SET NULL with their name copied onto the row
--     (employment records outlive a leaver).
--   - an exported card is locked; deletes need the purge flag, as for
--     shift_audit_events (018), which is how a workspace is deleted.
-- ============================================================

CREATE TABLE IF NOT EXISTS timecards (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id              UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id             UUID REFERENCES profiles(id) ON DELETE SET NULL,
  employee_name           TEXT NOT NULL,
  shift_id                BIGINT,
  shift_snapshot          JSONB,
  recorded_clock_in_at    TIMESTAMPTZ NOT NULL,
  recorded_clock_out_at   TIMESTAMPTZ,
  clock_in_at             TIMESTAMPTZ NOT NULL,
  clock_out_at            TIMESTAMPTZ,
  break_minutes           INTEGER NOT NULL DEFAULT 0 CHECK (break_minutes BETWEEN 0 AND 600),
  status                  TEXT NOT NULL DEFAULT 'open'
                          CHECK (status IN ('open', 'pending', 'approved', 'rejected')),
  source                  TEXT NOT NULL DEFAULT 'self' CHECK (source IN ('self', 'manager')),
  flags                   TEXT[] NOT NULL DEFAULT '{}',
  employee_note           TEXT CHECK (employee_note IS NULL OR length(employee_note) <= 500),
  decided_by              UUID REFERENCES profiles(id) ON DELETE SET NULL,
  decided_by_name         TEXT,
  decided_at              TIMESTAMPTZ,
  decision_reason         TEXT CHECK (decision_reason IS NULL OR length(decision_reason) <= 500),
  export_batch_id         UUID,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (clock_out_at IS NULL OR clock_out_at > clock_in_at)
);

-- One open card per person: a second clock-in cannot slip in.
CREATE UNIQUE INDEX IF NOT EXISTS uq_timecards_one_open
  ON timecards (employee_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_timecards_company_in
  ON timecards (company_id, clock_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_timecards_employee_in
  ON timecards (employee_id, clock_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_timecards_company_status
  ON timecards (company_id, status);

-- One UPDATE is let through the lock: when a person's profile row is deleted,
-- the ON DELETE SET NULL foreign keys clear employee_id and decided_by, and
-- Postgres carries that out as an UPDATE from inside its own trigger
-- (pg_trigger_depth() is 2 there, 1 for a statement a client sends). Without
-- this no one who ever clocked in could be removed once a card of theirs was
-- exported. Only those two columns may change, only to NULL, and the copied
-- names stay; the same change sent by a client is refused like any other.
CREATE OR REPLACE FUNCTION timecards_guard() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF current_setting('minishift.audit_purge', true) = 'on' THEN
      RETURN OLD;
    END IF;
    RAISE EXCEPTION 'timecards cannot be deleted' USING ERRCODE = 'restrict_violation';
  END IF;
  IF pg_trigger_depth() > 1
     AND (NEW.employee_id IS NULL OR NEW.employee_id IS NOT DISTINCT FROM OLD.employee_id)
     AND (NEW.decided_by IS NULL OR NEW.decided_by IS NOT DISTINCT FROM OLD.decided_by)
     AND to_jsonb(NEW) - 'employee_id' - 'decided_by'
         = to_jsonb(OLD) - 'employee_id' - 'decided_by' THEN
    RETURN NEW;
  END IF;
  IF OLD.export_batch_id IS NOT NULL THEN
    RAISE EXCEPTION 'timecard % was exported and is locked', OLD.id
      USING ERRCODE = 'restrict_violation';
  END IF;
  IF NEW.recorded_clock_in_at IS DISTINCT FROM OLD.recorded_clock_in_at
     OR (OLD.recorded_clock_out_at IS NOT NULL
         AND NEW.recorded_clock_out_at IS DISTINCT FROM OLD.recorded_clock_out_at) THEN
    RAISE EXCEPTION 'recorded punch times are never changed'
      USING ERRCODE = 'restrict_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS timecards_guard_update ON timecards;
CREATE TRIGGER timecards_guard_update BEFORE UPDATE ON timecards
  FOR EACH ROW EXECUTE FUNCTION timecards_guard();
DROP TRIGGER IF EXISTS timecards_guard_delete ON timecards;
CREATE TRIGGER timecards_guard_delete BEFORE DELETE ON timecards
  FOR EACH ROW EXECUTE FUNCTION timecards_guard();

-- Every edit, decision and export of a card, never changed or removed.
CREATE TABLE IF NOT EXISTS timecard_events (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id   UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  timecard_id  UUID NOT NULL,
  occurred_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  event_type   TEXT NOT NULL CHECK (event_type IN
               ('clocked_in', 'clocked_out', 'edited', 'manual_created',
                'approved', 'rejected', 'reopened', 'exported')),
  actor_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  actor_label  TEXT NOT NULL,
  reason       TEXT CHECK (reason IS NULL OR length(reason) <= 500),
  before_state JSONB,
  after_state  JSONB
);
CREATE INDEX IF NOT EXISTS idx_timecard_events_card
  ON timecard_events (company_id, timecard_id, id);

-- Append-only, as shift_audit_events (018) is: UPDATE and TRUNCATE are always
-- refused, DELETE only with the purge flag set. The one UPDATE let through is
-- the foreign key clearing actor_id when a profile is deleted (see above).
CREATE OR REPLACE FUNCTION timecard_events_guard() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE'
     AND current_setting('minishift.audit_purge', true) = 'on' THEN
    RETURN OLD;
  END IF;
  IF TG_OP = 'UPDATE' AND pg_trigger_depth() > 1
     AND NEW.actor_id IS NULL
     AND to_jsonb(NEW) - 'actor_id' = to_jsonb(OLD) - 'actor_id' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'timecard_events is append-only (% refused)', TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

DROP TRIGGER IF EXISTS timecard_events_no_update ON timecard_events;
CREATE TRIGGER timecard_events_no_update BEFORE UPDATE ON timecard_events
  FOR EACH ROW EXECUTE FUNCTION timecard_events_guard();
DROP TRIGGER IF EXISTS timecard_events_no_delete ON timecard_events;
CREATE TRIGGER timecard_events_no_delete BEFORE DELETE ON timecard_events
  FOR EACH ROW EXECUTE FUNCTION timecard_events_guard();
DROP TRIGGER IF EXISTS timecard_events_no_truncate ON timecard_events;
CREATE TRIGGER timecard_events_no_truncate BEFORE TRUNCATE ON timecard_events
  FOR EACH STATEMENT EXECUTE FUNCTION timecard_events_guard();

-- One row per payroll export: which range, how many cards, how many minutes.
CREATE TABLE IF NOT EXISTS timecard_exports (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id       UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_by_name  TEXT NOT NULL,
  from_date        DATE NOT NULL,
  to_date          DATE NOT NULL,
  row_count        INTEGER NOT NULL,
  total_minutes    INTEGER NOT NULL,
  rounding_minutes SMALLINT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Rounding is applied to paid hours at export only; stored times are never
-- rounded. 0 means exact minutes.
ALTER TABLE company_settings
  ADD COLUMN IF NOT EXISTS timecard_rounding_minutes SMALLINT NOT NULL DEFAULT 0
  CHECK (timecard_rounding_minutes IN (0, 5, 6, 10, 15));

-- Once the app runs as minishift_tenant (docs/HARDENING.md), that role may
-- add and read, and correct a card, but not rewrite history or remove a card.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'minishift_tenant') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON timecard_events FROM minishift_tenant;
    REVOKE DELETE, TRUNCATE ON timecards FROM minishift_tenant;
  END IF;
END $$;

-- Same policy as 016_tenant_rls.sql: reads and writes see only the
-- transaction's company (app.company_id), and an unset company sees nothing.
ALTER TABLE timecards ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON timecards;
CREATE POLICY tenant_isolation ON timecards
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

ALTER TABLE timecard_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON timecard_events;
CREATE POLICY tenant_isolation ON timecard_events
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

ALTER TABLE timecard_exports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON timecard_exports;
CREATE POLICY tenant_isolation ON timecard_exports
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());
