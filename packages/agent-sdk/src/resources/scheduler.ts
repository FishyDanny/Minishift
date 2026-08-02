import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { SchedulerResult } from '@minishift/shared';

export class SchedulerResource {
  constructor(private client: MinishiftClient) {}

  async generateSchedule(params: {
    shifts: unknown[];
    availabilities: unknown[];
    employees: unknown[];
    existing_shifts?: unknown[];
  }): Promise<ApiResponse<SchedulerResult>> {
    const { data } = await this.client.http.post(
      '/api/scheduler/generate-schedule',
      params,
    );
    return data;
  }
}
