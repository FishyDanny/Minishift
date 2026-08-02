import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerRosterTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'rosters_get_my_roster',
    'Get the company roster. Requires manager or admin scope.',
    {},
    async () => {
      const result = await getClient().rosters.getMyRoster();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'rosters_get_by_id',
    'Get a specific roster by ID. Requires manager or admin scope.',
    {
      rosterId: z.number().describe('The numeric ID of the roster'),
    },
    async ({ rosterId }) => {
      const result = await getClient().rosters.getMyRosterFromId(rosterId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'rosters_create',
    'Create a new roster. Requires manager or admin scope.',
    {
      date: z.string().describe('ISO 8601 date for the roster'),
      shifts: z.array(z.unknown()).describe('Array of shift objects'),
    },
    async (params) => {
      const result = await getClient().rosters.createRoster(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'rosters_update',
    'Update an existing roster. Requires manager or admin scope.',
    {
      roster_id: z.number().describe('The numeric ID of the roster to update'),
      shifts: z.array(z.unknown()).describe('Updated array of shift objects'),
    },
    async (params) => {
      const result = await getClient().rosters.updateRoster(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'rosters_delete',
    'Delete a roster. Requires manager or admin scope.',
    {
      rosterId: z.number().describe('The numeric ID of the roster to delete'),
    },
    async ({ rosterId }) => {
      const result = await getClient().rosters.deleteRoster(rosterId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
