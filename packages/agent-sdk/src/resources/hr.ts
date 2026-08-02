import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';

export class HrResource {
  constructor(private client: MinishiftClient) {}

  // --- Policies ---

  async createPolicy(params: {
    title: string;
    content: string;
  }): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post('/api/hr/policies', params);
    return data;
  }

  async publishPolicy(policyId: string): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post(
      `/api/hr/policies/${policyId}/publish`,
    );
    return data;
  }

  async listPolicies(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/hr/policies');
    return data;
  }

  async getPendingPolicies(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/hr/policies/pending');
    return data;
  }

  async acknowledgePolicy(policyId: string): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post(
      `/api/hr/policies/${policyId}/acknowledge`,
    );
    return data;
  }

  // --- Onboarding ---

  async getOnboarding(profileId: string): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get(
      `/api/hr/onboarding/${profileId}`,
    );
    return data;
  }

  async completeOnboardingTask(taskId: string): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.patch(
      `/api/hr/onboarding/${taskId}`,
    );
    return data;
  }

  // --- Offboarding ---

  async createOffboarding(profileId: string): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post(
      `/api/hr/offboarding/${profileId}`,
    );
    return data;
  }

  async completeOffboardingTask(taskId: string): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.patch(
      `/api/hr/offboarding/${taskId}`,
    );
    return data;
  }

  // --- Screenings ---

  async createScreening(params: {
    profile_id: string;
    type: string;
  }): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post('/api/hr/screenings', params);
    return data;
  }

  async getScreenings(profileId: string): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get(
      `/api/hr/screenings/${profileId}`,
    );
    return data;
  }

  // --- Profiles ---

  async getProfile(id: string): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get(`/api/hr/profiles/${id}`);
    return data;
  }

  async updateProfileExtension(
    id: string,
    params: Record<string, unknown>,
  ): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.patch(
      `/api/hr/profiles/${id}/extension`,
      params,
    );
    return data;
  }

  async uploadDocument(
    profileId: string,
    params: { name: string; url: string },
  ): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post(
      `/api/hr/profiles/${profileId}/documents`,
      params,
    );
    return data;
  }

  // --- Violations ---

  async listViolations(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/hr/violations');
    return data;
  }
}
