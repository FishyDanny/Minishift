/**
 * API key types for headless/agent access.
 *
 * Keys are formatted msk_<32 random hex bytes>. Only a bcrypt hash is
 * persisted; the raw key is returned once at creation time and never again.
 * Backing table: db/migrations/005_api_keys.sql.
 */

/**
 * A row from the api_keys table as exposed to callers.
 *
 * key_hash is deliberately excluded — the repository widens this to
 * `ApiKeyRecord & { key_hash: string }` only for the prefix lookup that
 * performs verification.
 */
export interface ApiKeyRecord {
  id: string;
  company_id: string;
  created_by: string;
  key_prefix: string;
  label: string | null;
  scope_role: string | null;
  is_active: boolean;
  last_used_at: string | null;
  expires_at: string | null;
  created_at: string;
}

/**
 * Response for key creation. This is the only place raw_key is ever returned.
 */
export interface ApiKeyCreateResponse {
  id: string;
  raw_key: string;
  key_prefix: string;
  label: string | null;
  scope_role: string | null;
  expires_at: string | null;
  created_at: string;
}

/**
 * Response for listing a company's active keys.
 */
export interface ApiKeyListResponse {
  keys: ApiKeyRecord[];
}

/**
 * Authentication context attached to req.apiKey once a key validates.
 * The camelCase naming mirrors the session user context rather than the
 * snake_case database row.
 */
export interface ApiKeyAuth {
  keyId: string;
  companyId: string;
  scopeRole: string | null;
  label: string | null;
}
