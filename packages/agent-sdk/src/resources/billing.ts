import type { MinishiftClient } from '../client';
import type { ApiResponse } from '../types';
import type {
  SubscriptionInfo,
  CheckoutResponse,
  PortalResponse,
} from '@minishift/shared';

export class BillingResource {
  constructor(private client: MinishiftClient) {}

  async getSubscription(): Promise<ApiResponse<SubscriptionInfo>> {
    const { data } = await this.client.http.get('/api/billing/subscription');
    return data;
  }

  async createCheckout(params: {
    plan: string;
  }): Promise<ApiResponse<CheckoutResponse>> {
    const { data } = await this.client.http.post(
      '/api/billing/checkout',
      params,
    );
    return data;
  }

  async createPortal(): Promise<ApiResponse<PortalResponse>> {
    const { data } = await this.client.http.post('/api/billing/portal');
    return data;
  }
}
