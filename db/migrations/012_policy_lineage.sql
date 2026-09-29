-- ============================================================
-- 012_policy_lineage.sql - policy lineage, withdrawal and body
-- format (#115, #110). Idempotent; safe to re-run.
--
-- Until now the policy *title* was the lineage key: the next version
-- number, which version a publish superseded and the "latest per
-- policy" list were all keyed on (company_id, title). A rename could
-- not be expressed without forking the history. Each lineage now has a
-- stable policy_group_id, backfilled by grouping the existing rows on
-- (company_id, title), so every current lineage is preserved exactly.
--
-- policy_acknowledgements reference policies.id, which this does not
-- touch, so no acknowledgement needs rewriting.
--
-- archived_at marks a published version withdrawn without a
-- replacement: it leaves every pending list, and its history and
-- acknowledgements stay. Rows an acknowledgement points at are never
-- deleted; only unpublished drafts can be.
--
-- body_format: rows that exist before this migration are 'plain' and
-- keep rendering as typed; new rows default to 'markdown'.
-- ============================================================

ALTER TABLE policies ADD COLUMN IF NOT EXISTS policy_group_id UUID;

WITH lineages AS (
  SELECT company_id, title, gen_random_uuid() AS group_id
  FROM policies
  WHERE policy_group_id IS NULL
  GROUP BY company_id, title
)
UPDATE policies p
SET policy_group_id = l.group_id
FROM lineages l
WHERE p.policy_group_id IS NULL
  AND p.company_id = l.company_id
  AND p.title = l.title;

ALTER TABLE policies ALTER COLUMN policy_group_id SET DEFAULT gen_random_uuid();
ALTER TABLE policies ALTER COLUMN policy_group_id SET NOT NULL;

-- One version number per lineage; also serialises two drafts racing for it.
CREATE UNIQUE INDEX IF NOT EXISTS uq_policies_group_version
  ON policies (policy_group_id, version);
CREATE INDEX IF NOT EXISTS idx_policies_company_group
  ON policies (company_id, policy_group_id);

ALTER TABLE policies ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

ALTER TABLE policies
  ADD COLUMN IF NOT EXISTS body_format TEXT NOT NULL DEFAULT 'plain';
ALTER TABLE policies ALTER COLUMN body_format SET DEFAULT 'markdown';

DO $$
BEGIN
  ALTER TABLE policies
    ADD CONSTRAINT policies_body_format_check
    CHECK (body_format IN ('plain', 'markdown'));
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_policy_acknowledgements_policy
  ON policy_acknowledgements (policy_id, policy_version);
