import { pool } from '../utils/database';
import type { ApiKeyRecord } from '../../../shared/types/api-key.types';

export interface CreateApiKeyParams {
  companyId: string;
  createdBy: string;
  keyHash: string;
  keyPrefix: string;
  label: string | null;
  scopeRole: string | null;
  expiresAt: string | null;
}

export async function insertApiKey(
  params: CreateApiKeyParams,
): Promise<ApiKeyRecord> {
  const { rows } = await pool.query<ApiKeyRecord>(
    `INSERT INTO api_keys (company_id, created_by, key_hash, key_prefix, label, scope_role, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, company_id, created_by, key_prefix, label, scope_role, is_active, last_used_at, expires_at, created_at`,
    [
      params.companyId,
      params.createdBy,
      params.keyHash,
      params.keyPrefix,
      params.label,
      params.scopeRole,
      params.expiresAt,
    ],
  );
  return rows[0];
}

export async function findApiKeysByCompany(
  companyId: string,
): Promise<ApiKeyRecord[]> {
  const { rows } = await pool.query<ApiKeyRecord>(
    `SELECT id, company_id, created_by, key_prefix, label, scope_role, is_active, last_used_at, expires_at, created_at
     FROM api_keys
     WHERE company_id = $1 AND is_active = true
     ORDER BY created_at DESC`,
    [companyId],
  );
  return rows;
}

export async function findApiKeyById(
  keyId: string,
  companyId: string,
): Promise<ApiKeyRecord | null> {
  const { rows } = await pool.query<ApiKeyRecord>(
    `SELECT id, company_id, created_by, key_prefix, label, scope_role, is_active, last_used_at, expires_at, created_at
     FROM api_keys
     WHERE id = $1 AND company_id = $2`,
    [keyId, companyId],
  );
  return rows[0] ?? null;
}

export async function findActiveApiKeysByPrefix(
  keyPrefix: string,
): Promise<Array<ApiKeyRecord & { key_hash: string }>> {
  const { rows } = await pool.query<ApiKeyRecord & { key_hash: string }>(
    `SELECT id, company_id, created_by, key_hash, key_prefix, label, scope_role, is_active, last_used_at, expires_at, created_at
     FROM api_keys
     WHERE key_prefix = $1 AND is_active = true`,
    [keyPrefix],
  );
  return rows;
}

export async function revokeApiKeyById(
  keyId: string,
  companyId: string,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE api_keys SET is_active = false
     WHERE id = $1 AND company_id = $2 AND is_active = true`,
    [keyId, companyId],
  );
  return (rowCount ?? 0) > 0;
}

export async function touchApiKeyLastUsed(keyId: string): Promise<void> {
  await pool.query(
    `UPDATE api_keys SET last_used_at = now() WHERE id = $1`,
    [keyId],
  );
}
