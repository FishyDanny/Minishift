import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerBillingTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'billing_get_subscription',
    'Get the current subscription status for the company.',
    {},
    async () => {
      const result = await getClient().billing.getSubscription();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'billing_create_checkout',
    'Start a Stripe checkout session to subscribe to a plan. Requires admin scope.',
    {
      plan: z.string().describe('Plan ID: small, pro, or premium'),
    },
    async ({ plan }) => {
      const result = await getClient().billing.createCheckout({ plan });
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'billing_open_portal',
    'Open the Stripe customer portal to manage billing. Requires admin scope.',
    {},
    async () => {
      const result = await getClient().billing.createPortal();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
