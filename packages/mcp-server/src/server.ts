import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { MinishiftClient } from '@minishift/agent-sdk';
import { registerShiftTools } from './tools/shifts.tools';
import { registerRosterTools } from './tools/rosters.tools';
import { registerAvailabilityTools } from './tools/availabilities.tools';
import { registerBidTools } from './tools/bids.tools';
import { registerTemplateTools } from './tools/templates.tools';
import { registerSchedulerTools } from './tools/scheduler.tools';
import { registerBillingTools } from './tools/billing.tools';
import { registerHrTools } from './tools/hr.tools';
import { registerMonitorTools } from './tools/monitor.tools';
import { registerUserTools } from './tools/users.tools';
import { registerApiKeyTools } from './tools/api-keys.tools';

function getClient(): MinishiftClient {
  const baseUrl = process.env.MINISHIFT_API_URL || 'http://localhost:3080';
  const apiKey = process.env.MINISHIFT_API_KEY;
  if (!apiKey) {
    throw new Error(
      'MINISHIFT_API_KEY environment variable is required. ' +
        'Create an API key via POST /api-keys (Admin only) and set it here.',
    );
  }
  return new MinishiftClient({ baseUrl, apiKey });
}

export function createMinishiftMcpServer(): McpServer {
  const server = new McpServer({
    name: 'minishift-mcp',
    version: '1.0.0',
  });

  // Lazy-initialised client — created on first tool invocation
  let client: MinishiftClient | null = null;

  function requireClient(): MinishiftClient {
    if (!client) {
      client = getClient();
    }
    return client;
  }

  // Register all tool groups
  registerShiftTools(server, requireClient);
  registerRosterTools(server, requireClient);
  registerAvailabilityTools(server, requireClient);
  registerBidTools(server, requireClient);
  registerTemplateTools(server, requireClient);
  registerSchedulerTools(server, requireClient);
  registerBillingTools(server, requireClient);
  registerHrTools(server, requireClient);
  registerMonitorTools(server, requireClient);
  registerUserTools(server, requireClient);
  registerApiKeyTools(server, requireClient);

  return server;
}
