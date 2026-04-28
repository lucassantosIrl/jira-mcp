import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { GET_TIMESHEET_TOOL_NAME, type GetTimesheetTool } from './tools/get-timesheet.tool.js';
import { GET_MYSELF_TOOL_NAME, type GetMyselfTool } from './tools/get-myself.tool.js';

export class McpServer {
  private readonly server: Server;

  constructor(
    private readonly getTimesheetTool: GetTimesheetTool,
    private readonly getMyselfTool: GetMyselfTool,
  ) {
    this.server = new Server(
      { name: 'jira-mcp', version: '1.0.0' },
      { capabilities: { tools: {} } },
    );

    this.registerHandlers();
  }

  private registerHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, () => ({
      tools: [this.getTimesheetTool.definition, this.getMyselfTool.definition],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      if (name === GET_TIMESHEET_TOOL_NAME) {
        return this.getTimesheetTool.handle(args);
      }

      if (name === GET_MYSELF_TOOL_NAME) {
        return this.getMyselfTool.handle(args);
      }

      throw new McpError(ErrorCode.MethodNotFound, `Tool not found: ${name}`);
    });
  }

  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('[MCP] Jira MCP server running on stdio');
  }
}
