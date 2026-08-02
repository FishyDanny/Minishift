import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { Roster } from '@minishift/shared';

export class RostersResource {
  constructor(private client: MinishiftClient) {}

  async getMyRoster(): Promise<ApiResponse<Roster>> {
    const { data } = await this.client.http.get('/api/rosters/my-roster');
    return data;
  }

  async getMyRosterFromId(rosterId: number): Promise<ApiResponse<Roster>> {
    const { data } = await this.client.http.get(
      '/api/rosters/my-roster-from-id',
      { params: { roster_id: rosterId } },
    );
    return data;
  }

  async createRoster(params: {
    date: string;
    shifts: unknown[];
  }): Promise<ApiResponse<Roster>> {
    const { data } = await this.client.http.post(
      '/api/rosters/my-roster',
      params,
    );
    return data;
  }

  async updateRoster(params: {
    roster_id: number;
    shifts: unknown[];
  }): Promise<ApiResponse<Roster>> {
    const { data } = await this.client.http.patch(
      '/api/rosters/my-roster',
      params,
    );
    return data;
  }

  async deleteRoster(rosterId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete('/api/rosters/my-roster', {
      data: { roster_id: rosterId },
    });
    return data;
  }
}
