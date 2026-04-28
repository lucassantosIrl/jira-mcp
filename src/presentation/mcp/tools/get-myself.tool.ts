import { z } from 'zod';
import type { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { JiraApiError } from '../../../domain/errors/jira-api.error.js';
import type { GetMyselfUseCase } from '../../../application/use-cases/get-myself/get-myself.use-case.js';

export const GET_MYSELF_TOOL_NAME = 'get_myself';

const GetMyselfInputSchema = z.object({}).strict();

export const GET_MYSELF_TOOL_DEFINITION: Tool = {
  name: GET_MYSELF_TOOL_NAME,
  description:
    'Returns information about the currently authenticated Jira user, including accountId, emailAddress and displayName.',
  inputSchema: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
};

export class GetMyselfTool {
  constructor(private readonly useCase: GetMyselfUseCase) {}

  get definition(): Tool {
    return GET_MYSELF_TOOL_DEFINITION;
  }

  async handle(rawInput: unknown): Promise<CallToolResult> {
    const parseResult = GetMyselfInputSchema.safeParse(rawInput ?? {});

    if (!parseResult.success) {
      return this.errorResponse(
        `Invalid input: ${parseResult.error.errors.map((e) => e.message).join(', ')}`,
      );
    }

    try {
      const result = await this.useCase.execute();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  private handleError(error: unknown): CallToolResult {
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
