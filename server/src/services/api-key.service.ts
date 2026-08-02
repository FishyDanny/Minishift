import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import {
  insertApiKey,
  findApiKeysByCompany,
  findApiKeyById,
  findActiveApiKeysByPrefix,
  revokeApiKeyById,
  touchApiKeyLastUsed,
} from '../data-access/api-key.repository';
import type {
  ApiKeyRecord,
  ApiKeyCreateResponse,
  ApiKeyListResponse,
  ApiKeyAuth,
} from '../../../shared/types/api-key.types';

const BCRYPT_ROUNDS = 10;
const KEY_PREFIX = 'msk_';
const KEY_BYTES = 32;

export function generateApiKey(): {
  rawKey: string;
  keyHash: string;
  keyPrefix: string;
} {
  const rawBytes = crypto.randomBytes(KEY_BYTES);
  const rawKey = KEY_PREFIX + rawBytes.toString('hex');
  const keyPrefix = rawKey.slice(0, 11); // "msk_" + first 7 hex chars
  return { rawKey, keyHash: '', keyPrefix };
}

export async function hashApiKey(rawKey: string): Promise<string> {
  return bcrypt.hash(rawKey, BCRYPT_ROUNDS);
}

export async function verifyApiKey(
  rawKey: string,
  storedHash: string,
): Promise<boolean> {
  return bcrypt.compare(rawKey, storedHash);
}

export async function createApiKey(
  companyId: string,
  createdBy: string,
  label: string | null,
  scopeRole: string | null,
  expiresAt: string | null,
): Promise<ApiKeyCreateResponse> {
  const { rawKey, keyPrefix } = generateApiKey();
  const keyHash = await hashApiKey(rawKey);

  const record = await insertApiKey({
    companyId,
    createdBy,
    keyHash,
    keyPrefix,
    label,
    scopeRole,
    expiresAt,
  });

  return {
    id: record.id,
    raw_key: rawKey,
    key_prefix: record.key_prefix,
    label: record.label,
    scope_role: record.scope_role,
    expires_at: record.expires_at,
    created_at: record.created_at,
  };
}

export async function listApiKeys(
  companyId: string,
): Promise<ApiKeyListResponse> {
  const keys = await findApiKeysByCompany(companyId);
  return { keys };
}

export async function revokeApiKey(
  keyId: string,
  companyId: string,
): Promise<boolean> {
  return revokeApiKeyById(keyId, companyId);
}

export class ApiKeyAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiKeyAuthError';
  }
}

export async function validateApiKey(rawKey: string): Promise<ApiKeyAuth> {
  if (!rawKey.startsWith(KEY_PREFIX)) {
    throw new ApiKeyAuthError('Invalid API key format');
  }

  const keyPrefix = rawKey.slice(0, 11);
  const candidates = await findActiveApiKeysByPrefix(keyPrefix);

  if (candidates.length === 0) {
    // Constant-time-ish delay to avoid prefix enumeration
    await bcrypt.compare(rawKey, '$2a$10$invalidhashplaceholder');
    throw new ApiKeyAuthError('Invalid API key');
  }

  for (const candidate of candidates) {
    const valid = await verifyApiKey(rawKey, candidate.key_hash);
    if (valid) {
      // Check expiry
      if (candidate.expires_at && new Date(candidate.expires_at) < new Date()) {
        throw new ApiKeyAuthError('API key has expired');
      }

      // Update last_used_at (fire-and-forget)
      touchApiKeyLastUsed(candidate.id).catch(() => {
        // Non-critical — suppress
      });

      return {
        keyId: candidate.id,
        companyId: candidate.company_id,
        scopeRole: candidate.scope_role,
        label: candidate.label,
      };
    }
  }

  throw new ApiKeyAuthError('Invalid API key');
}
