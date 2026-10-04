import express from 'express';
import type { Server } from 'http';
import type { AddressInfo } from 'net';
import { mockData, resetMockData } from '../helpers/mockDatabase';
import { createTestShift, createTestUser } from '../helpers/factories';
import { Role, Employee } from '../../../shared/types/user.types';
import type { Shift } from '../../../shared/types/shift.types';
import type { ApiKeyAuth } from '../../../shared/types/api-key.types';

/**
 * The MCP tool `shifts_bulk_assign`, end to end: the real tool handler from
 * packages/mcp-server, the real agent SDK client (axios and its error
 * interceptor) from packages/agent-sdk, over HTTP to the real routes, signed
 * in with a manager-scoped API key through the real API-key middleware.
 *
 * Only the database is in memory (and the key lookup that would read it).
 * The compliance check is the real one, against the default limits in the
 * venue's timezone (Australia/Sydney). June 2026 is AEST (UTC+10) throughout.
 */

const API_KEY = 'msk_test_manager_key';
const COMPANY = 'test-company-123';

jest.mock('../../src/data-access/tenancy.repository', () =>
  jest.requireActual('../helpers/tenancyMock').tenancyMock(),
);

// An API key scoped to a manager in the test company. Any other key is refused
// the way the real lookup refuses it.
jest.mock('../../src/services/api-key.service', () => {
  const actual = jest.requireActual<
    typeof import('../../src/services/api-key.service')
  >('../../src/services/api-key.service');
  return {
    ...actual,
    validateApiKey: jest.fn(async (token: string): Promise<ApiKeyAuth> => {
      if (token !== 'msk_test_manager_key') {
        throw new actual.ApiKeyAuthError('Invalid API key');
      }
      return {
        keyId: 'key-1',
        companyId: 'test-company-123',
        scopeRole: 'manager',
        label: 'MCP test key',
      };
    }),
  };
});

// No session sign-in in this suite; only the API-key branch is used.
jest.mock('../../src/middleware/auth.middleware', () => ({
  requireAuth: jest.fn(
    (
      _req: unknown,
      res: { status(_code: number): { json(_body: object): void } },
    ) => res.status(401).json({ error: 'Unauthorized' }),
  ),
}));

jest.mock('../../src/data-access/settings.repository', () => {
  const { testCompanySettings } = jest.requireActual('../helpers/mockSettings');
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

jest.mock('../../src/data-access/shift.repository', () => {
  const { mockData: data } = jest.requireActual<
    typeof import('../helpers/mockDatabase')
  >('../helpers/mockDatabase');
  return {
    getShiftById: jest.fn(
      async (id: number | string) => data.shifts.get(String(id)) ?? null,
    ),
    getScheduledShiftsByEmployee: jest.fn(async (employeeId: string) =>
      Array.from(data.shifts.values()).filter(
        (s) => s.employee_id === employeeId && s.status === 'scheduled',
      ),
    ),
    updateShiftEmployee: jest.fn(
      async (shiftId: number | string, employeeId: string) => {
        const row = data.shifts.get(String(shiftId));
        if (row) row.employee_id = employeeId;
      },
    ),
  };
});

// The tool module builds zod schemas when it registers. Those only matter to
// the MCP server's own argument parsing, which this suite does not run, so a
// chainable stand-in is enough (packages/ has no install of zod 3).
jest.mock(
  'zod',
  () => {
    interface SchemaStub {
      describe(_text: string): SchemaStub;
      optional(): SchemaStub;
      min(_n: number): SchemaStub;
      max(_n: number): SchemaStub;
    }
    const schema = (): SchemaStub => {
      const stub: SchemaStub = {
        describe: () => stub,
        optional: () => stub,
        min: () => stub,
        max: () => stub,
      };
      return stub;
    };
    return {
      z: {
        number: schema,
        string: schema,
        boolean: schema,
        array: schema,
        object: schema,
      },
    };
  },
  { virtual: true },
);

import shiftRoutes from '../../src/routes/shift.routes';

// --- The packages, loaded at runtime ---------------------------------------
// Required rather than imported so the server's `tsc` does not pull packages/
// (and their uninstalled dependencies) into its program. These interfaces are
// the slice of each module this suite uses.

interface BulkAssignment {
  shift_id: number;
  employee_id: string;
}

interface ToolText {
  type: 'text';
  text: string;
}

interface ToolResult {
  content: ToolText[];
  isError?: boolean;
}

type ToolHandler = (_args: Record<string, unknown>) => Promise<ToolResult>;

interface ToolRegistry {
  tool(
    _name: string,
    _description: string,
    _schema: unknown,
    _handler: ToolHandler,
  ): void;
}

interface SdkApiError extends Error {
  status: number;
  details?: { results?: unknown[] };
}

interface SdkClient {
  shifts: {
    bulkAssignShifts(_params: {
      assignments: BulkAssignment[];
    }): Promise<{ success: boolean; results?: unknown[] }>;
  };
}

interface SdkClientModule {
  MinishiftClient: new (_options: {
    baseUrl: string;
    apiKey: string;
  }) => SdkClient;
}

interface ShiftToolsModule {
  registerShiftTools(_server: ToolRegistry, _getClient: () => SdkClient): void;
}

const { MinishiftClient } = jest.requireActual<SdkClientModule>(
  '../../../packages/agent-sdk/src/client',
);
const { registerShiftTools } = jest.requireActual<ShiftToolsModule>(
  '../../../packages/mcp-server/src/tools/shifts.tools',
);

// --- The server ------------------------------------------------------------

const app = express();
app.use(express.json());
app.use('/api/shifts', shiftRoutes);

let server: Server;
let client: SdkClient;
const tools = new Map<string, ToolHandler>();

beforeAll(async () => {
  server = await new Promise<Server>((resolve) => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  });
  const { port } = server.address() as AddressInfo;
  client = new MinishiftClient({
    baseUrl: `http://127.0.0.1:${port}`,
    apiKey: API_KEY,
  });
  registerShiftTools(
    {
      tool: (name, _description, _schema, handler) => {
        tools.set(name, handler);
      },
    },
    () => client,
  );
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

/**
 * Call a tool the way McpServer does. In @modelcontextprotocol/sdk 1.x
 * (dist/cjs/server/mcp.js, `createToolError`), a handler that throws becomes
 * an isError result whose text is `error.message` for an Error and
 * `String(error)` for anything else.
 */
async function callTool(
  name: string,
  args: Record<string, unknown>,
): Promise<ToolResult> {
  const handler = tools.get(name);
  if (!handler) throw new Error(`No tool registered as ${name}`);
  try {
    return await handler(args);
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: error instanceof Error ? error.message : String(error),
        },
      ],
      isError: true,
    };
  }
}

/** An instant in Sydney during June 2026 (AEST, UTC+10). */
const aest = (day: string, time: string): Date =>
  new Date(`2026-06-${day}T${time}:00+10:00`);

const shift = (
  id: string,
  employeeId: string | null,
  start: Date,
  end: Date,
): Shift =>
  createTestShift({
    id,
    // The shared Shift type says string; an open shift's column is null.
    employee_id: employeeId as string,
    company_id: COMPANY,
    time_start: start,
    time_end: end,
    status: 'scheduled',
  });

describe('MCP shifts_bulk_assign, through the agent SDK and the API', () => {
  let alice: Employee;

  beforeEach(() => {
    resetMockData();
    alice = createTestUser({
      id: 'alice-1',
      first_name: 'Alice',
      role: Role.Employee,
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reports a non-compliant assignment to the agent by shift and rule, and assigns nothing', async () => {
    // Alice finishes at 23:00 on Monday; shift 101 starts at 06:00 Tuesday.
    shift('100', alice.id, aest('15', '14:00'), aest('15', '23:00'));
    shift('101', null, aest('16', '06:00'), aest('16', '14:00'));
    shift('102', null, aest('18', '09:00'), aest('18', '17:00'));

    const result = await callTool('shifts_bulk_assign', {
      assignments: [
        { shift_id: 101, employee_id: alice.id },
        { shift_id: 102, employee_id: alice.id },
      ],
    });

    expect(result.isError).toBe(true);
    const text = result.content[0].text;
    expect(text).toMatch(/shift 101/i);
    expect(text).toMatch(/less than 10 hrs/);
    expect(text).not.toMatch(/shift 102/i);
    expect(mockData.shifts.get('101')?.employee_id).toBeNull();
    expect(mockData.shifts.get('102')?.employee_id).toBeNull();
  });

  it('gives SDK callers the per-assignment results on the error', async () => {
    shift('100', alice.id, aest('15', '14:00'), aest('15', '23:00'));
    shift('101', null, aest('16', '06:00'), aest('16', '14:00'));

    const failure = await client.shifts
      .bulkAssignShifts({
        assignments: [{ shift_id: 101, employee_id: alice.id }],
      })
      .then(
        () => null,
        (error: unknown) => error,
      );

    expect(failure).toBeInstanceOf(Error);
    const apiError = failure as SdkApiError;
    expect(apiError.status).toBe(400);
    expect(apiError.details?.results).toEqual([
      {
        shift_id: 101,
        employee_id: alice.id,
        compliant: false,
        warnings: [expect.stringMatching(/less than 10 hrs/)],
      },
    ]);
  });

  it('assigns a compliant batch and returns each result to the agent', async () => {
    shift('120', null, aest('18', '09:00'), aest('18', '17:00'));
    shift('121', null, aest('19', '09:00'), aest('19', '17:00'));

    const result = await callTool('shifts_bulk_assign', {
      assignments: [
        { shift_id: 120, employee_id: alice.id },
        { shift_id: 121, employee_id: alice.id },
      ],
    });

    expect(result.isError).toBeUndefined();
    const body = JSON.parse(result.content[0].text) as {
      success: boolean;
      results: unknown[];
    };
    expect(body.success).toBe(true);
    expect(body.results).toEqual([
      { shift_id: 120, employee_id: alice.id, compliant: true, warnings: [] },
      { shift_id: 121, employee_id: alice.id, compliant: true, warnings: [] },
    ]);
    expect(mockData.shifts.get('120')?.employee_id).toBe(alice.id);
    expect(mockData.shifts.get('121')?.employee_id).toBe(alice.id);
  });
});
