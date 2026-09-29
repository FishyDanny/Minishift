-- 011: a saved receipt for every roster publish.
--
-- Numbered 011 and independent of 010 on purpose: 010 is being written on
-- another branch (template tenancy), and the migration runner tracks files
-- by name, so either can be applied first.
--
-- 009 stamps rosters.published_at, which says *that* a week was published but
-- not what went out. A receipt is a snapshot taken at the moment of
-- publishing: who published, when, the limits in force, what the check found
-- (including any breach the owner chose to publish anyway), every shift and
-- who was on it, and the hours per person. It is the owner's record of their
-- own limits, not an award or legal check, and it does not change if the
-- roster is edited afterwards.

CREATE TABLE IF NOT EXISTS roster_publish_receipts (
  id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id         UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  published_by       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  -- Kept as text so the receipt still names the publisher if their profile
  -- is later removed.
  published_by_name  TEXT NOT NULL,
  published_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  week_start         DATE NOT NULL,
  week_end           DATE NOT NULL,
  timezone           TEXT NOT NULL,
  limits             JSONB NOT NULL,
  totals             JSONB NOT NULL,
  violations         JSONB NOT NULL DEFAULT '[]'::jsonb,
  shifts             JSONB NOT NULL DEFAULT '[]'::jsonb,
  hours_by_person    JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_publish_receipts_company_week
  ON roster_publish_receipts (company_id, week_start, published_at DESC);
