import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerBidTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'bids_get_available',
    'Get all shifts available for bidding.',
    {},
    async () => {
      const result = await getClient().bids.getAvailable();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'bids_get_mine',
    'Get all bids placed by the authenticated user.',
    {},
    async () => {
      const result = await getClient().bids.getMine();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'bids_get_bidders',
    'Get all bidders for a specific shift with fit scores.',
    {
      shiftId: z.number().describe('The numeric ID of the shift'),
    },
    async ({ shiftId }) => {
      const result = await getClient().bids.getBiddersForShift(shiftId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'bids_place',
    'Place a bid on an available shift.',
    {
      shift_id: z.number().describe('The numeric ID of the shift to bid on'),
      priority: z
        .string()
        .optional()
        .describe('Priority: Interested, Really want it, Urgent'),
      note: z.string().optional().describe('Optional note for the manager'),
    },
    async (params) => {
      const result = await getClient().bids.placeBid(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'bids_place_bulk',
    'Place bids on multiple shifts at once.',
    {
      shift_ids: z.array(z.number()).describe('Array of shift IDs to bid on'),
      priority: z.string().optional(),
      note: z.string().optional(),
    },
    async (params) => {
      const result = await getClient().bids.placeBulkBids(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'bids_withdraw',
    'Withdraw a previously placed bid.',
    {
      shiftId: z
        .number()
        .describe('The numeric ID of the shift to withdraw the bid from'),
    },
    async ({ shiftId }) => {
      const result = await getClient().bids.withdrawBid(shiftId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
