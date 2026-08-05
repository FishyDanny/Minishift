import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerUserTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'users_get_employees',
    'Get all employees in the company. Requires manager or admin scope.',
    {},
    async () => {
      const result = await getClient().users.getEmployees();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'users_change_role',
    'Change an employee role. Requires admin scope.',
    {
      userId: z.string().describe('UUID of the employee'),
      role: z
        .string()
        .describe('New role: Employee, TeamLeader, Manager, or Admin'),
    },
    async ({ userId, role }) => {
      const result = await getClient().users.changeRole(userId, role);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
