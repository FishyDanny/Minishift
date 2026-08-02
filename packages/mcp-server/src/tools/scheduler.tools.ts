import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerSchedulerTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'scheduler_generate',
    'Auto-generate a balanced schedule using the OR-Tools CP-SAT solver. Requires manager or admin scope.',
    {
      shifts: z
        .array(z.unknown())
        .describe('Array of shift templates to fill'),
      availabilities: z
        .array(z.unknown())
        .describe('Array of employee availability entries'),
      employees: z
        .array(z.unknown())
        .describe('Array of employees to schedule'),
      existing_shifts: z
        .array(z.unknown())
        .optional()
        .describe('Existing shifts to consider as constraints'),
    },
    async (params) => {
      const result = await getClient().scheduler.generateSchedule(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
