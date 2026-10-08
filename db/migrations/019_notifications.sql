-- ============================================================
-- 019_notifications.sql - the in-app notifications centre (#2). Idempotent.
-- Reverse with db/rollback/019_notifications.sql.
--
-- One row per notification per person. A notification is made from a shift
-- audit event (018) by the listener in services/notification.service.ts, so
-- source_event_id points at the audit event with no foreign key: audit
-- events are purged on their own schedule and a notification must not follow.
--
-- The unique index makes the listener idempotent: an event tells a person
-- about a given kind of thing at most once, even if it runs twice.
--
-- title and body hold only what the recipient may see: their own shift, their
-- own trade. They are never about a third person's shifts.
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id       UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  recipient_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type             TEXT NOT NULL,
  title            TEXT NOT NULL,
  body             TEXT NOT NULL,
  -- An in-app path such as /shift-trading, never an external URL.
  link             TEXT CHECK (link IS NULL OR link LIKE '/%'),
  source_event_id  BIGINT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at          TIMESTAMPTZ,
  emailed_at       TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_event_recipient
  ON notifications (recipient_id, type, source_event_id)
  WHERE source_event_id IS NOT NULL;

-- The bell asks "how many unread" every minute per person.
CREATE INDEX IF NOT EXISTS idx_notifications_unread
  ON notifications (recipient_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_time
  ON notifications (recipient_id, created_at DESC, id);
CREATE INDEX IF NOT EXISTS idx_notifications_created
  ON notifications (created_at);

-- Same policy as 016_tenant_rls.sql: reads and writes see only the
-- transaction's company (app.company_id), and an unset company sees nothing.
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON notifications;
CREATE POLICY tenant_isolation ON notifications
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());
