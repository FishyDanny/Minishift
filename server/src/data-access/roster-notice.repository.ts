import { pool } from '../utils/database';

/** Someone who may be told about their shifts. */
export interface NoticeRecipient {
  id: string;
  email: string;
  first_name: string;
  is_sample: boolean;
}

/** The profiles behind these ids, limited to this company. */
export const getNoticeRecipients = async (
  companyId: string,
  profileIds: readonly string[],
): Promise<NoticeRecipient[]> => {
  if (profileIds.length === 0) return [];
  const { rows } = await pool.query<NoticeRecipient>(
    `SELECT id, email, first_name, COALESCE(is_sample, false) AS is_sample
     FROM profiles
     WHERE company_id = $1 AND id = ANY($2::uuid[])`,
    [companyId, profileIds],
  );
  return rows;
};

export const getVenueName = async (companyId: string): Promise<string> => {
  const { rows } = await pool.query<{ name: string }>(
    'SELECT name FROM companies WHERE id = $1',
    [companyId],
  );
  return rows[0]?.name ?? 'Your venue';
};
