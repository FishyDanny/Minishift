import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { Employee } from '@minishift/shared';

export class UsersResource {
  constructor(private client: MinishiftClient) {}

  async getEmployees(): Promise<ApiResponse<Employee[]>> {
    const { data } = await this.client.http.get('/api/user/get-employees');
    return data;
  }

  async changeRole(
    userId: string,
    role: string,
  ): Promise<ApiResponse<Employee>> {
    const { data } = await this.client.http.patch(
      `/api/user/${userId}/change-role`,
      { role },
    );
    return data;
  }
}
