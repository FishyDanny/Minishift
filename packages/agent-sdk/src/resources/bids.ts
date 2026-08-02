import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { AvailableShift, MyBidShift, ShiftBid } from '@minishift/shared';

export class BidsResource {
  constructor(private client: MinishiftClient) {}

  async getAvailable(): Promise<ApiResponse<AvailableShift[]>> {
    const { data } = await this.client.http.get('/api/bids/available');
    return data;
  }

  async getMine(): Promise<ApiResponse<MyBidShift[]>> {
    const { data } = await this.client.http.get('/api/bids/mine');
    return data;
  }

  async getBiddersForShift(
    shiftId: number,
  ): Promise<ApiResponse<ShiftBid[]>> {
    const { data } = await this.client.http.get(
      `/api/bids/shift/${shiftId}/bidders`,
    );
    return data;
  }

  async placeBid(params: {
    shift_id: number;
    priority?: string;
    note?: string;
  }): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post('/api/bids', params);
    return data;
  }

  async placeBulkBids(params: {
    shift_ids: number[];
    priority?: string;
    note?: string;
  }): Promise<ApiResponse<{ results: unknown[] }>> {
    const { data } = await this.client.http.post('/api/bids/bulk', params);
    return data;
  }

  async withdrawBid(shiftId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete(`/api/bids/${shiftId}`);
    return data;
  }
}
