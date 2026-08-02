import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';

export class MonitorResource {
  constructor(private client: MinishiftClient) {}

  // --- Dashboard (Manager/Admin, Premium) ---

  async getDashboard(): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get('/api/monitor/dashboard');
    return data;
  }

  async getActivity(profileId: string): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get(
      `/api/monitor/activity/${profileId}`,
    );
    return data;
  }

  async getProductivity(): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get('/api/monitor/productivity');
    return data;
  }

  async getConsentRoster(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/monitor/consent-roster');
    return data;
  }

  async updateRetention(params: {
    days: number;
  }): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.patch(
      '/api/monitor/retention',
      params,
    );
    return data;
  }

  // --- Blocklist (Manager/Admin, Premium) ---

  async listBlocklist(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/monitor/blocklist');
    return data;
  }

  async createBlocklist(params: {
    domain: string;
    reason?: string;
  }): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post(
      '/api/monitor/blocklist',
      params,
    );
    return data;
  }

  async updateBlocklistEntry(
    id: string,
    params: { domain?: string; reason?: string },
  ): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.patch(
      `/api/monitor/blocklist/${id}`,
      params,
    );
    return data;
  }

  async deleteBlocklistEntry(id: string): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete(
      `/api/monitor/blocklist/${id}`,
    );
    return data;
  }

  // --- Self-service (Employee) ---

  async getSelf(): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get('/api/monitor/self');
    return data;
  }

  async revokeConsent(): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post(
      '/api/monitor/consent/revoke',
    );
    return data;
  }

  async exportSelf(): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get('/api/monitor/export');
    return data;
  }

  async deleteSelf(): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post('/api/monitor/delete');
    return data;
  }
}
