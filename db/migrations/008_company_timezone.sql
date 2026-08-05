-- 008: the venue's timezone.
--
-- Compliance limits are rules about the venue's day: "12 hours in a day" and
-- "10 hours rest between consecutive days" only mean anything once you know
-- where midnight falls. Until now both the solver and the violation feed
-- inferred this from whatever timezone the Node process happened to run in,
-- so the same roster judged differently depending on the server's clock.
--
-- Defaults to Australia/Sydney, the market the product is sold into.
--
-- The value is validated against SUPPORTED_TIMEZONES in the settings
-- controller rather than by a CHECK constraint: Postgres does not allow a
-- subquery over pg_timezone_names inside CHECK, and a hardcoded list here
-- would drift from the one the API and the settings form share.

ALTER TABLE company_settings
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Australia/Sydney';
