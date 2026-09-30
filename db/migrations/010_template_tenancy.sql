-- 010: give the template building blocks a company.
--
-- templates carried company_id, but the rows it points at did not:
-- template_roster and template_shifts were global, so any account could read,
-- edit or delete any other company's by id. Handlers now check every id they
-- are given against the caller's company, and these two tables need a column
-- to check against.
--
-- Existing rows are attributed through the template that references them:
-- templates.rosters holds template_roster ids, and template_roster.shifts holds
-- template_shifts ids, as JSON numbers (or strings, where a client sent them
-- that way). A row no template reaches keeps a NULL company. NULL never equals
-- a company id, so an orphan becomes invisible to everyone -- the safe way to
-- be wrong.
--
-- Independent of 009_roster_publishing on the site-merge branch: the two touch
-- disjoint tables, so either may apply first.

ALTER TABLE template_roster
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

ALTER TABLE template_shifts
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

UPDATE template_roster tr
SET company_id = t.company_id
FROM templates t
WHERE tr.company_id IS NULL
  AND (t.rosters @> to_jsonb(tr.id) OR t.rosters @> to_jsonb(tr.id::text));

UPDATE template_shifts ts
SET company_id = tr.company_id
FROM template_roster tr
WHERE ts.company_id IS NULL
  AND tr.company_id IS NOT NULL
  AND (tr.shifts @> to_jsonb(ts.id) OR tr.shifts @> to_jsonb(ts.id::text));

CREATE INDEX IF NOT EXISTS idx_template_roster_company
  ON template_roster (company_id);

CREATE INDEX IF NOT EXISTS idx_template_shifts_company
  ON template_shifts (company_id);
