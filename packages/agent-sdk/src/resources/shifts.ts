import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { BulkAssignResponse, Shift } from '@minishift/shared';

export class ShiftsResource {
  constructor(private client: MinishiftClient) {}

  async getMyShifts(): Promise<ApiResponse<Shift[]>> {
    const { data } = await this.client.http.get('/api/shifts/my-shifts');
    return data;
  }

  async getShiftById(shiftId: number): Promise<ApiResponse<Shift>> {
    const { data } = await this.client.http.get(
      `/api/shifts/shift-id/${shiftId}`,
    );
    return data;
  }

  async getShiftsByEmployee(employeeId: string): Promise<ApiResponse<Shift[]>> {
    const { data } = await this.client.http.get(
      `/api/shifts/employee/${employeeId}`,
    );
    return data;
  }

  async getDepartmentShifts(): Promise<ApiResponse<Shift[]>> {
    const { data } = await this.client.http.get('/api/shifts/department');
    return data;
  }

  async searchShiftsByName(name: string): Promise<ApiResponse<Shift[]>> {
    const { data } = await this.client.http.get('/api/shifts/search', {
      params: { name },
    });
    return data;
  }

  async createShift(params: {
    time_start: string;
    time_end: string;
    role_tag?: string;
    roster_id?: number;
    creator_id: string;
    company_id: string;
  }): Promise<ApiResponse<Shift>> {
    const { data } = await this.client.http.post('/api/shifts/create', params);
    return data;
  }

  async createShiftNoRoster(params: {
    time_start: string;
    time_end: string;
    role_tag?: string;
    creator_id: string;
    company_id: string;
  }): Promise<ApiResponse<Shift>> {
    const { data } = await this.client.http.post(
      '/api/shifts/createShiftNoRoster',
      params,
    );
    return data;
  }

  async assignShift(params: {
    shift_id: number;
    employee_id: string;
  }): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.patch(
      '/api/shifts/assignShift',
      params,
    );
    return data;
  }

  /**
   * All or nothing. Every assignment is checked against the venue's daily
   * cap, monthly cap and minimum rest, counting the earlier ones in the same
   * call. If any fails, nothing is assigned and this rejects with a
   * MinishiftApiError whose message names each failing assignment and whose
   * `details` is the response, with a result for every item.
   */
  async bulkAssignShifts(params: {
    assignments: Array<{ shift_id: number; employee_id: string }>;
  }): Promise<BulkAssignResponse> {
    const { data } = await this.client.http.patch(
      '/api/shifts/bulk-assign',
      params,
    );
    return data;
  }

  async updateShift(params: {
    shift_id: number;
    time_start?: string;
    time_end?: string;
    role_tag?: string;
  }): Promise<ApiResponse<Shift>> {
    const { data } = await this.client.http.patch('/api/shifts/update', params);
    return data;
  }

  async deleteShift(shiftId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete('/api/shifts/delete', {
      data: { shift_id: shiftId },
    });
    return data;
  }

  async getUnassignedShifts(params: {
    month: number;
    year: number;
  }): Promise<ApiResponse<Shift[]>> {
    const { data } = await this.client.http.get('/api/shifts/unassigned', {
      params,
    });
    return data;
  }

  // --- Shift Trading ---

  async postShift(params: { shift_id: number }): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post(
      '/api/shifts/post-shift',
      params,
    );
    return data;
  }

  async getMyPostedShifts(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/shifts/my-posted-shifts');
    return data;
  }

  async getAvailableShifts(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/shifts/available-shifts');
    return data;
  }

  async offerTrade(params: {
    posted_shift_id: number;
    offered_shift_id: number;
  }): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post(
      '/api/shifts/offer-trade',
      params,
    );
    return data;
  }

  async getTradeRequests(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get('/api/shifts/trade-requests');
    return data;
  }

  async cancelPostShift(shiftId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete('/api/shifts/cancel-post', {
      data: { shift_id: shiftId },
    });
    return data;
  }

  async ownerRespondToOffer(params: {
    trade_id: number;
    accepted: boolean;
  }): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post(
      '/api/shifts/owner-respond-offer',
      params,
    );
    return data;
  }

  async managerRespondToTrade(params: {
    trade_id: number;
    approved: boolean;
    reason?: string;
  }): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.post(
      '/api/shifts/manager-action',
      params,
    );
    return data;
  }

  async getMyOutgoingTrades(): Promise<ApiResponse<unknown[]>> {
    const { data } = await this.client.http.get(
      '/api/shifts/my-outgoing-trades',
    );
    return data;
  }

  async cancelTradeOffer(tradeId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete(
      '/api/shifts/cancel-trade-offer',
      { data: { trade_id: tradeId } },
    );
    return data;
  }
}
