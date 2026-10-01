-- ============================================================
-- 015_subscription_mirror.sql - what the webhook mirrors from a
-- Stripe subscription beyond plan and status. Idempotent.
--
-- stripe_subscription_id: the subscription the company's plan comes
--   from, so a late event about an older, ended subscription cannot
--   cancel a newer one.
-- current_period_end / cancel_at_period_end: a cancellation from the
--   billing portal takes effect at the end of the paid month, and the
--   Billing page says when.
-- ============================================================

ALTER TABLE companies ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN
  NOT NULL DEFAULT false;
