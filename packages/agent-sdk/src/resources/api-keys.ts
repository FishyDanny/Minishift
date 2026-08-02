import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type {
  ApiKeyCreateResponse,
  ApiKeyListResponse,
} from '@minishift/shared';

/**
 * API key management resource.
 *
 * Note: these endpoints require session auth (Admin only), so they are
 * typically NOT usable with an API key. They are included for completeness
 * when using the SDK with a session cookie in browser-like environments.
 */
export class ApiKeysResource {
  constructor(private client: MinishiftClient) {}

  async list(): Promise<ApiResponse<ApiKeyListResponse>> {
    const { data } = await this.client.http.get('/api/api-keys');
    return data;
  }

  async create(params: {
    label?: string;
    scope_role?: string;
    expires_at?: string;
  }): Promise<ApiResponse<ApiKeyCreateResponse>> {
    const { data } = await this.client.http.post('/api/api-keys', params);
    return data;
  }

  async revoke(id: string): Promise<ApiResponse<{ revoked: boolean }>> {
    const { data } = await this.client.http.delete(`/api/api-keys/${id}`);
    return data;
  }
}
