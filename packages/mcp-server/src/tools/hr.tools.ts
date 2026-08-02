import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerHrTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'hr_list_policies',
    'List all HR policies. Requires manager or admin scope.',
    {},
    async () => {
      const result = await getClient().hr.listPolicies();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_get_pending_policies',
    'Get policies pending acknowledgement for the authenticated user.',
    {},
    async () => {
      const result = await getClient().hr.getPendingPolicies();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_create_policy',
    'Create a new HR policy. Requires admin scope.',
    {
      title: z.string().describe('Policy title'),
      content: z.string().describe('Policy content'),
    },
    async (params) => {
      const result = await getClient().hr.createPolicy(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_publish_policy',
    'Publish a draft policy. Requires admin scope.',
    {
      policyId: z.string().describe('UUID of the policy to publish'),
    },
    async ({ policyId }) => {
      const result = await getClient().hr.publishPolicy(policyId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_acknowledge_policy',
    'Acknowledge a policy.',
    {
      policyId: z.string().describe('UUID of the policy to acknowledge'),
    },
    async ({ policyId }) => {
      const result = await getClient().hr.acknowledgePolicy(policyId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_get_onboarding',
    'Get onboarding tasks for an employee.',
    {
      profileId: z.string().describe('UUID of the employee profile'),
    },
    async ({ profileId }) => {
      const result = await getClient().hr.getOnboarding(profileId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_complete_onboarding_task',
    'Mark an onboarding task as complete.',
    {
      taskId: z.string().describe('UUID of the onboarding task'),
    },
    async ({ taskId }) => {
      const result = await getClient().hr.completeOnboardingTask(taskId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_get_profile',
    'Get an enriched HR profile for an employee.',
    {
      id: z.string().describe('UUID of the employee profile'),
    },
    async ({ id }) => {
      const result = await getClient().hr.getProfile(id);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'hr_list_violations',
    'List compliance violations. Requires manager or admin scope.',
    {},
    async () => {
      const result = await getClient().hr.listViolations();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
