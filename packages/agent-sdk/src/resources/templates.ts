import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type { Template } from '@minishift/shared';

export class TemplatesResource {
  constructor(private client: MinishiftClient) {}

  async getFromStatus(status: string): Promise<ApiResponse<Template[]>> {
    const { data } = await this.client.http.get(
      '/api/templates/get-from-status',
      { params: { status } },
    );
    return data;
  }

  async getTemplate(templateId: number): Promise<ApiResponse<Template>> {
    const { data } = await this.client.http.get('/api/templates/get-template', {
      params: { template_id: templateId },
    });
    return data;
  }

  async getRoster(rosterId: number): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get('/api/templates/get-roster', {
      params: { roster_id: rosterId },
    });
    return data;
  }

  async getShift(shiftId: number): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.get('/api/templates/get-shift', {
      params: { shift_id: shiftId },
    });
    return data;
  }

  async makeTemplate(params: {
    name: string;
    description?: string;
  }): Promise<ApiResponse<Template>> {
    const { data } = await this.client.http.post(
      '/api/templates/make-template',
      params,
    );
    return data;
  }

  async makeShift(params: {
    template_id: number;
    role: string;
    time_start: string;
    time_stop: string;
  }): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post(
      '/api/templates/make-shift',
      params,
    );
    return data;
  }

  async makeRoster(params: {
    template_id: number;
    name: string;
  }): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.post(
      '/api/templates/make-roster',
      params,
    );
    return data;
  }

  async publishDraft(templateId: number): Promise<ApiResponse<Template>> {
    const { data } = await this.client.http.patch(
      '/api/templates/publish-draft',
      { template_id: templateId },
    );
    return data;
  }

  async archiveTemplate(templateId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.patch('/api/templates/archive', {
      template_id: templateId,
    });
    return data;
  }

  async patchRoster(params: {
    roster_id: number;
    name?: string;
  }): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.patch(
      '/api/templates/patch-roster',
      params,
    );
    return data;
  }

  async patchShift(params: {
    shift_id: number;
    role?: string;
    time_start?: string;
    time_stop?: string;
  }): Promise<ApiResponse<unknown>> {
    const { data } = await this.client.http.patch(
      '/api/templates/patch-shift',
      params,
    );
    return data;
  }

  async deleteShift(shiftId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete(
      '/api/templates/delete-shifts',
      { data: { shift_id: shiftId } },
    );
    return data;
  }

  async deleteRoster(rosterId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete(
      '/api/templates/delete-roster',
      { data: { roster_id: rosterId } },
    );
    return data;
  }

  async deleteTemplate(templateId: number): Promise<ApiResponse<void>> {
    const { data } = await this.client.http.delete(
      '/api/templates/delete-template',
      { data: { template_id: templateId } },
    );
    return data;
  }
}
