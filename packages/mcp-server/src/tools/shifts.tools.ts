import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MinishiftClient } from '@minishift/agent-sdk';

export function registerShiftTools(
  server: McpServer,
  getClient: () => MinishiftClient,
): void {
  server.tool(
    'shifts_get_my_shifts',
    'Retrieve all shifts assigned to the currently authenticated employee (determined by the API key scope).',
    {},
    async () => {
      const result = await getClient().shifts.getMyShifts();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_get_by_id',
    'Retrieve a specific shift by its numeric ID.',
    {
      shiftId: z.number().describe('The numeric ID of the shift to retrieve'),
    },
    async ({ shiftId }) => {
      const result = await getClient().shifts.getShiftById(shiftId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_get_by_employee',
    'Retrieve all shifts for a specific employee. Requires manager or admin scope.',
    {
      employeeId: z.string().describe('UUID of the employee'),
    },
    async ({ employeeId }) => {
      const result = await getClient().shifts.getShiftsByEmployee(employeeId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_get_department',
    'Retrieve all shifts for the department. Requires manager or admin scope.',
    {},
    async () => {
      const result = await getClient().shifts.getDepartmentShifts();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_create',
    'Create a new shift on the roster. Requires manager or admin scope.',
    {
      time_start: z.string().describe('ISO 8601 start time of the shift'),
      time_end: z.string().describe('ISO 8601 end time of the shift'),
      role_tag: z.string().optional().describe('Role tag for the shift'),
      roster_id: z
        .number()
        .optional()
        .describe('ID of the roster this shift belongs to'),
      creator_id: z.string().describe('UUID of the user creating the shift'),
      company_id: z.string().describe('UUID of the company'),
    },
    async (params) => {
      const result = await getClient().shifts.createShift(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_assign',
    'Assign a shift to an employee. Requires manager or admin scope.',
    {
      shift_id: z.number().describe('The numeric ID of the shift'),
      employee_id: z.string().describe('UUID of the employee to assign'),
    },
    async (params) => {
      const result = await getClient().shifts.assignShift(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_bulk_assign',
    "Bulk assign multiple shifts to employees. Every assignment is checked against the venue's daily cap, monthly cap and minimum rest between shifts, counting the earlier assignments in the same call. All or nothing: if any assignment fails, nothing is assigned and the error names each failing shift and the rule it breaks; the others can be sent again on their own. Requires manager or admin scope.",
    {
      assignments: z
        .array(
          z.object({
            shift_id: z.number(),
            employee_id: z.string(),
          }),
        )
        .describe('Array of { shift_id, employee_id } pairs'),
    },
    async ({ assignments }) => {
      const result = await getClient().shifts.bulkAssignShifts({ assignments });
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_update',
    'Update a shift. Requires manager or admin scope.',
    {
      shift_id: z.number().describe('The numeric ID of the shift to update'),
      time_start: z.string().optional().describe('New ISO 8601 start time'),
      time_end: z.string().optional().describe('New ISO 8601 end time'),
      role_tag: z.string().optional().describe('New role tag'),
    },
    async (params) => {
      const result = await getClient().shifts.updateShift(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_delete',
    'Delete a shift. Requires manager or admin scope.',
    {
      shiftId: z.number().describe('The numeric ID of the shift to delete'),
    },
    async ({ shiftId }) => {
      const result = await getClient().shifts.deleteShift(shiftId);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_get_unassigned',
    'Get unassigned shifts for a given month.',
    {
      month: z.number().min(1).max(12).describe('Month (1-12)'),
      year: z.number().describe('Year (e.g. 2026)'),
    },
    async (params) => {
      const result = await getClient().shifts.getUnassignedShifts(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  // --- Trading tools ---

  server.tool(
    'shifts_post_for_trade',
    'Post a shift for trading so other employees can offer to take it.',
    {
      shift_id: z.number().describe('The numeric ID of the shift to post'),
    },
    async ({ shift_id }) => {
      const result = await getClient().shifts.postShift({ shift_id });
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_get_my_posted',
    'Get all shifts the authenticated user has posted for trading.',
    {},
    async () => {
      const result = await getClient().shifts.getMyPostedShifts();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_get_available_for_trade',
    'Get all shifts available for trading across the company.',
    {},
    async () => {
      const result = await getClient().shifts.getAvailableShifts();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_offer_trade',
    'Make a trade offer: offer one of your shifts in exchange for a posted shift.',
    {
      posted_shift_id: z.number().describe('ID of the posted shift you want'),
      offered_shift_id: z
        .number()
        .describe('ID of your shift you are offering in exchange'),
    },
    async (params) => {
      const result = await getClient().shifts.offerTrade(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_respond_to_trade_offer',
    'Accept or reject a trade offer made on your posted shift.',
    {
      trade_id: z.number().describe('ID of the trade offer'),
      accepted: z.boolean().describe('True to accept, false to reject'),
    },
    async (params) => {
      const result = await getClient().shifts.ownerRespondToOffer(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'shifts_manager_trade_action',
    'Approve or reject a trade as a manager. Requires manager or admin scope.',
    {
      trade_id: z.number().describe('ID of the trade'),
      approved: z.boolean().describe('True to approve, false to reject'),
      reason: z
        .string()
        .optional()
        .describe('Optional reason for the decision'),
    },
    async (params) => {
      const result = await getClient().shifts.managerRespondToTrade(params);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
