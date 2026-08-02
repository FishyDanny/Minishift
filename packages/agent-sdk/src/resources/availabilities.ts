import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { AvailabilityEntry } from '@minishift/shared';

export class AvailabilitiesResource {
  constructor(private client: MinishiftClient) {}

  async getAvailabilities(): Promise<ApiResponse<AvailabilityEntry[]>> {
    const { data } = await this.client.http.get('/api/availabilities');
    return data;
  }

  async getAvailabilitiesForMonth(params: {
    month: number;
    year: number;
  }): Promise<ApiResponse<AvailabilityEntry[]>> {
    const { data } = await this.client.http.get('/api/availabilities/month', {
      params,
    });
    return data;
  }

  async createAvailability(params: {
    start: string;
    end: string;
    full_day?: boolean;
    repeat?: string;
    repeat_end?: string;
  }): Promise<ApiResponse<AvailabilityEntry>> {
    const { data } = await this.client.http.post(
      '/api/availabilities',
      params,
    );
    return data;
  }

  async updateAvailability(
    id: string,
    params: {
      start?: string;
      end?: string;
      full_day?: boolean;
      repeat?: string;
      repeat_end?: string;
    },
  ): Promise<ApiResponse<AvailabilityEntry>> {
    const { data } = await this.client.http.patch(
      `/api/availabilities/${id}`,
      params,
    );
    return data;
  }

  async deleteAvailability(id: string): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete(
      `/api/availabilities/${id}`,
    );
    return data;
  }
}
