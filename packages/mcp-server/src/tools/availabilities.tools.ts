import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerAvailabilityTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'availabilities_get_all',
    'Get all availability entries for the authenticated user.',
    {},
    async () => {
      const result = await getClient().availabilities.getAvailabilities();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'availabilities_get_month',
    'Get availability entries for a specific month.',
    {
      month: z.number().min(1).max(12).describe('Month (1-12)'),
      year: z.number().describe('Year (e.g. 2026)'),
    },
    async (params) => {
      const result =
        await getClient().availabilities.getAvailabilitiesForMonth(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'availabilities_create',
    'Create a new availability entry.',
    {
      start: z.string().describe('ISO 8601 start time'),
      end: z.string().describe('ISO 8601 end time'),
      full_day: z
        .boolean()
        .optional()
        .describe('Whether this is a full-day entry'),
      repeat: z
        .string()
        .optional()
        .describe(
          'Recurrence: None, Daily, Weekly, Fortnightly, Monthly, Weekday, Weekend',
        ),
      repeat_end: z
        .string()
        .optional()
        .describe('ISO 8601 end date for recurrence'),
    },
    async (params) => {
      const result =
        await getClient().availabilities.createAvailability(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'availabilities_update',
    'Update an existing availability entry.',
    {
      id: z.string().describe('UUID of the availability entry'),
      start: z.string().optional().describe('New ISO 8601 start time'),
      end: z.string().optional().describe('New ISO 8601 end time'),
      full_day: z.boolean().optional(),
      repeat: z.string().optional(),
      repeat_end: z.string().optional(),
    },
    async ({ id, ...params }) => {
      const result = await getClient().availabilities.updateAvailability(
        id,
        params,
      );
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'availabilities_delete',
    'Delete an availability entry.',
    {
      id: z.string().describe('UUID of the availability entry to delete'),
    },
    async ({ id }) => {
      const result = await getClient().availabilities.deleteAvailability(id);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
