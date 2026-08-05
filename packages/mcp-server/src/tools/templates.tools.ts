import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerTemplateTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'templates_get_by_status',
    'Get templates filtered by status. Requires manager or admin scope.',
    {
      status: z
        .string()
        .describe('Template status: draft, published, archived'),
    },
    async ({ status }) => {
      const result = await getClient().templates.getFromStatus(status);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'templates_create',
    'Create a new shift template. Requires manager or admin scope.',
    {
      name: z.string().describe('Template name'),
      description: z.string().optional().describe('Template description'),
    },
    async (params) => {
      const result = await getClient().templates.makeTemplate(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'templates_publish',
    'Publish a draft template. Requires manager or admin scope.',
    {
      templateId: z
        .number()
        .describe('The numeric ID of the template to publish'),
    },
    async ({ templateId }) => {
      const result = await getClient().templates.publishDraft(templateId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'templates_archive',
    'Archive a template. Requires manager or admin scope.',
    {
      templateId: z
        .number()
        .describe('The numeric ID of the template to archive'),
    },
    async ({ templateId }) => {
      const result = await getClient().templates.archiveTemplate(templateId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'templates_delete',
    'Delete a template. Requires manager or admin scope.',
    {
      templateId: z
        .number()
        .describe('The numeric ID of the template to delete'),
    },
    async ({ templateId }) => {
      const result = await getClient().templates.deleteTemplate(templateId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
