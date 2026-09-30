import { pool } from '../utils/database';

export const getTemplateFromStatus = async (
  companyId: string,
  status: string,
  created_by: string,
) => {
  const { rows } = await pool.query(
    `SELECT * FROM templates
     WHERE company_id = $1 AND template_status = $2 AND created_by = $3::uuid`,
    [companyId, status, created_by],
  );
  return rows;
};

export const getPublishFromStatus = async (
  companyId: string,
  status: string,
) => {
  const { rows } = await pool.query(
    `SELECT * FROM templates
     WHERE company_id = $1 AND template_status = $2`,
    [companyId, status],
  );
  return rows;
};

export const getRoster = async (id: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM template_roster WHERE id = $1::bigint`,
    [id],
  );
  return rows;
};

export const getShift = async (id: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM template_shifts WHERE id = $1::bigint`,
    [id],
  );
  return rows;
};

export const getTemplate = async (id: string) => {
  const { rows } = await pool.query(
    `SELECT * FROM templates WHERE id = $1::bigint`,
    [id],
  );
  return rows;
};

export const publishDraft = async (id: string, role: string) => {
  const { rows } = await pool.query(
    `UPDATE templates SET template_status = $2 WHERE id = $1::bigint RETURNING *`,
    [id, role],
  );
  return rows;
};

export const postShiftTemplate = async (
  timeStart: string,
  timeEnd: string,
  role: string,
  companyId: string,
) => {
  const { rows } = await pool.query(
    `INSERT INTO template_shifts (role, time_start, time_stop, company_id)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [role, timeStart, timeEnd, companyId],
  );
  return rows;
};

export const postRosterTemplate = async (
  name: string,
  shifts: number[],
  companyId: string,
) => {
  const { rows } = await pool.query(
    `INSERT INTO template_roster (roster_name, shifts, company_id)
     VALUES ($1, $2::jsonb, $3) RETURNING *`,
    [name, JSON.stringify(shifts), companyId],
  );
  return rows;
};

export const postTemplate = async (
  company_id: string,
  name: string,
  status: string,
  roster: number[],
  created_by: string | null,
) => {
  const { rows } = await pool.query(
    `INSERT INTO templates
       (company_id, template_name, template_status, created_by, rosters)
     VALUES ($1, $2, $3, $4::uuid, $5::jsonb) RETURNING *`,
    [company_id, name, status, created_by, JSON.stringify(roster)],
  );
  return rows;
};

export const patchRoster = async (id: string, currentTemplateId: string) => {
  // Atomic JSONB array append (replaces the read-modify-write).
  const { rows } = await pool.query(
    `UPDATE templates
     SET rosters = rosters || $2::jsonb
     WHERE id = $1::bigint
     RETURNING *`,
    [currentTemplateId, JSON.stringify([Number(id)])],
  );
  return rows;
};

export const patchShift = async (id: string, rosterId: string) => {
  // Atomic JSONB array append. template_roster.shifts is JSONB; pg
  // returns it as a JS array (no JSON.parse needed, unlike PostgREST).
  const { rows } = await pool.query(
    `UPDATE template_roster
     SET shifts = shifts || $2::jsonb
     WHERE id = $1::bigint
     RETURNING *`,
    [rosterId, JSON.stringify([Number(id)])],
  );
  return rows;
};

export const archiveTemplate = async (id: string, role: string) => {
  const { rows } = await pool.query(
    `UPDATE templates SET template_status = $2 WHERE id = $1::bigint RETURNING *`,
    [id, role],
  );
  return rows;
};

export const deleteShift = async (id: string, rosterId: string) => {
  const shiftIdNum = Number(id);

  const { rows: rosterRows } = await pool.query(
    `SELECT shifts FROM template_roster WHERE id = $1::bigint`,
    [rosterId],
  );
  if (rosterRows.length === 0) {
    throw new Error('Roster not found');
  }
  const currentShifts: number[] = rosterRows[0].shifts || [];
  const newTemplateShifts = currentShifts.filter((s) => s !== shiftIdNum);

  await pool.query(
    `UPDATE template_roster SET shifts = $2::jsonb WHERE id = $1::bigint`,
    [rosterId, JSON.stringify(newTemplateShifts)],
  );

  const { rows } = await pool.query(
    `DELETE FROM template_shifts WHERE id = $1::bigint RETURNING *`,
    [id],
  );
  return rows;
};

export const deleteRoster = async (id: string, templateId: string) => {
  const rosterIdNum = Number(id);

  const { rows: templateRows } = await pool.query(
    `SELECT rosters FROM templates WHERE id = $1::bigint`,
    [templateId],
  );
  if (templateRows.length === 0) {
    throw new Error('Template not found');
  }
  const currentRosters: number[] = templateRows[0].rosters || [];
  const newTemplateRosters = currentRosters.filter((r) => r !== rosterIdNum);

  await pool.query(
    `UPDATE templates SET rosters = $2::jsonb WHERE id = $1::bigint`,
    [templateId, JSON.stringify(newTemplateRosters)],
  );

  const { rows } = await pool.query(
    `DELETE FROM template_roster WHERE id = $1::bigint RETURNING *`,
    [id],
  );
  return rows;
};

export const deleteTemplate = async (id: string) => {
  const { rows } = await pool.query(
    `DELETE FROM templates WHERE id = $1::bigint RETURNING *`,
    [id],
  );
  return rows;
};
