import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { Employee } from '@minishift/shared';

export class AuthResource {
  constructor(private client: MinishiftClient) {}

  async register(params: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    companyName?: string;
    inviteCode?: string;
  }): Promise<ApiResponse<{ user: { id: string; email: string } }>> {
    const { data } = await this.client.http.post('/api/auth/register', params);
    return data;
  }

  async login(params: {
    email: string;
    password: string;
  }): Promise<{ user: { id: string; email: string } }> {
    const { data } = await this.client.http.post('/api/auth/login', params);
    return data;
  }

  async getProfile(userId?: string): Promise<ApiResponse<Employee>> {
    const { data } = await this.client.http.get('/api/auth/profile', {
      params: userId ? { userId } : undefined,
    });
    return data;
  }

  async generateInviteCode(): Promise<ApiResponse<{ code: string }>> {
    const { data } = await this.client.http.post('/api/auth/generate-code');
    return data;
  }

  async getAssignableUsers(): Promise<ApiResponse<Employee[]>> {
    const { data } = await this.client.http.get(
      '/api/auth/getAssignableUsers',
    );
    return data;
  }
}
