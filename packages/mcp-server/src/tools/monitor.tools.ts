import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerMonitorTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'monitor_get_dashboard',
    'Get the monitoring dashboard overview. Requires manager or admin scope with Premium plan.',
    {},
    async () => {
      const result = await getClient().monitor.getDashboard();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_get_activity',
    'Get activity data for a specific employee. Requires manager or admin scope with Premium plan.',
    {
      profileId: z.string().describe('UUID of the employee profile'),
    },
    async ({ profileId }) => {
      const result = await getClient().monitor.getActivity(profileId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_get_consent_roster',
    'Get the consent roster showing which employees have monitoring enabled. Requires manager or admin scope with Premium plan.',
    {},
    async () => {
      const result = await getClient().monitor.getConsentRoster();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_list_blocklist',
    'List blocked domains/apps. Requires manager or admin scope with Premium plan.',
    {},
    async () => {
      const result = await getClient().monitor.listBlocklist();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_create_blocklist_entry',
    'Add a domain or app to the blocklist. Requires admin scope with Premium plan.',
    {
      domain: z.string().describe('Domain or app name to block'),
      reason: z.string().optional().describe('Reason for blocking'),
    },
    async (params) => {
      const result = await getClient().monitor.createBlocklist(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_delete_blocklist_entry',
    'Remove an entry from the blocklist. Requires admin scope with Premium plan.',
    {
      id: z.string().describe('UUID of the blocklist entry'),
    },
    async ({ id }) => {
      const result = await getClient().monitor.deleteBlocklistEntry(id);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_get_self',
    'Get your own monitoring data (transparency).',
    {},
    async () => {
      const result = await getClient().monitor.getSelf();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_revoke_consent',
    'Revoke your monitoring consent.',
    {},
    async () => {
      const result = await getClient().monitor.revokeConsent();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_export_data',
    'Export all your monitoring data.',
    {},
    async () => {
      const result = await getClient().monitor.exportSelf();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'monitor_delete_data',
    'Request deletion of your monitoring data.',
    {},
    async () => {
      const result = await getClient().monitor.deleteSelf();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
