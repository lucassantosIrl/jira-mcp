import { z } from 'zod';
import type { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { InvalidWeekStartDateError } from '../../../domain/errors/invalid-week-start-date.error.js';
import { JiraApiError } from '../../../domain/errors/jira-api.error.js';
import type { GetWeeklyTimesheetUseCase } from '../../../application/use-cases/get-weekly-timesheet/get-weekly-timesheet.use-case.js';

export const GET_TIMESHEET_TOOL_NAME = 'get_timesheet';

export const GetTimesheetInputSchema = z.object({
  accountId: z
    .string({ required_error: 'accountId is required', invalid_type_error: 'accountId must be a string' })
    .min(1, 'accountId must not be empty'),
  weekStartDate: z
    .string({ required_error: 'weekStartDate is required', invalid_type_error: 'weekStartDate must be a string' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'weekStartDate must be in YYYY-MM-DD format'),
});

export type GetTimesheetInput = z.infer<typeof GetTimesheetInputSchema>;

export const GET_TIMESHEET_TOOL_DEFINITION: Tool = {
  name: GET_TIMESHEET_TOOL_NAME,
  description:
    'Returns all time entries (worklogs) logged by a Jira user for a specific week. ' +
    'The weekStartDate must be a Sunday (first day of the week) in YYYY-MM-DD format.',
  inputSchema: {
    type: 'object',
    properties: {
      accountId: {
        type: 'string',
        description: 'The Jira account ID of the user whose worklogs should be retrieved.',
      },
      weekStartDate: {
        type: 'string',
        description:
          'The start date of the week in YYYY-MM-DD format. Must be a Sunday (first day of the week).',
        pattern: '^\\d{4}-\\d{2}-\\d{2}$',
      },
    },
    required: ['accountId', 'weekStartDate'],
  },
};

export class GetTimesheetTool {
  constructor(private readonly useCase: GetWeeklyTimesheetUseCase) {}

  get definition(): Tool {
    return GET_TIMESHEET_TOOL_DEFINITION;
  }

  async handle(rawInput: unknown): Promise<CallToolResult> {
    const parseResult = GetTimesheetInputSchema.safeParse(rawInput);

    if (!parseResult.success) {
      return this.errorResponse(
        `Invalid input: ${parseResult.error.errors.map((e) => e.message).join(', ')}`,
      );
    }

    try {
      const result = await this.useCase.execute(parseResult.data);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  private handleError(error: unknown): CallToolResult {
    if (error instanceof InvalidWeekStartDateError) {
      return this.errorResponse(error.message);
    }

    if (error instanceof JiraApiError) {
      const detail = error.statusCode ? ` (HTTP ${error.statusCode})` : '';
      return this.errorResponse(`Jira API error${detail}: ${error.message}`);
    }

    if (error instanceof Error) {
      return this.errorResponse(`Unexpected error: ${error.message}`);
    }

    return this.errorResponse('An unknown error occurred.');
  }

  private errorResponse(message: string): CallToolResult {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ error: message }, null, 2),
        },
      ],
      isError: true,
    };
  }
}
