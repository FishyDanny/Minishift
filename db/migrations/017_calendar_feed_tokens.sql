-- ============================================================
-- 017_calendar_feed_tokens.sql - the secret behind a person's read-only
-- iCal feed of their own shifts (#5). Idempotent. Reverse with
-- db/rollback/017_calendar_feed_tokens.sql.
--
-- A calendar app polls the feed URL with no login, so the URL is the
-- credential. The token in it is 32 random bytes, shown to the person once
-- and never stored: only its SHA-256 is. A fast hash is right for a secret
-- that is already 256 bits of randomness, and it lets the feed be found with
-- one indexed lookup on every poll (bcrypt, as API keys use, would cost real
-- CPU on a Raspberry Pi for each poll).
--
-- company_id is on the row, although profile_id implies it, so the one
-- tenant_isolation policy from 016 applies to this table unchanged.
-- ============================================================

CREATE TABLE IF NOT EXISTS calendar_feed_tokens (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  profile_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  -- Lower-case hex SHA-256 of the token. The CHECK is a guard against a bug
  -- storing a raw token here.
  token_hash    TEXT NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at  TIMESTAMPTZ,
  revoked_at    TIMESTAMPTZ
);

-- One live feed per person. Revoked rows stay (who had a feed, and when it
-- ended) and do not count.
CREATE UNIQUE INDEX IF NOT EXISTS uq_calendar_feed_tokens_live
  ON calendar_feed_tokens (profile_id) WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_calendar_feed_tokens_company
  ON calendar_feed_tokens (company_id);

-- Same policy as 016_tenant_rls.sql: reads and writes see only the
-- transaction's company (app.company_id), and an unset company sees nothing.
ALTER TABLE calendar_feed_tokens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON calendar_feed_tokens;
CREATE POLICY tenant_isolation ON calendar_feed_tokens
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());
