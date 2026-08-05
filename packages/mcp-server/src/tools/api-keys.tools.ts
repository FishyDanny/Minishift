import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerApiKeyTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'api_keys_list',
    'List all API keys for the company. Requires admin scope (session auth — not usable with API key auth).',
    {},
    async () => {
      const result = await getClient().apiKeys.list();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'api_keys_create',
    'Create a new API key for headless/agent access. The raw key is only returned once. Requires admin scope (session auth).',
    {
      label: z.string().optional().describe('Human-readable name for the key'),
      scope_role: z
        .string()
        .optional()
        .describe(
          'Role scope: Employee, TeamLeader, Manager, Admin. Omit for full company access.',
        ),
      expires_at: z
        .string()
        .optional()
        .describe('ISO 8601 expiry date. Omit for no expiry.'),
    },
    async (params) => {
      const result = await getClient().apiKeys.create(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'api_keys_revoke',
    'Revoke an API key. Requires admin scope (session auth).',
    {
      id: z.string().describe('UUID of the API key to revoke'),
    },
    async ({ id }) => {
      const result = await getClient().apiKeys.revoke(id);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
