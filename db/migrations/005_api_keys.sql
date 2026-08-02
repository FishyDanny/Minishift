-- ============================================================
-- 005_api_keys: API key table for headless/agent access.
--
-- API keys are stateless JWTs (no Redis session) that allow
-- programmatic access to the Minishift API. Each key is scoped
-- to a company and optionally a role. The raw key is only shown
-- once at creation time; only a bcrypt hash is stored.
--
-- Key format: msk_<32 random hex bytes> (Stripe-like prefix).
-- ============================================================

CREATE TABLE IF NOT EXISTS api_keys (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  key_hash        TEXT NOT NULL,
  key_prefix      TEXT NOT NULL,
  label           TEXT,
  scope_role      TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  last_used_at    TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_keys_company ON api_keys(company_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_prefix ON api_keys(key_prefix);
