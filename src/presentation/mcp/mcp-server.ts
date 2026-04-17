import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import type { GetTimesheetTool } from './tools/get-timesheet.tool.js';

export class McpServer {
  private readonly server: Server;

  constructor(private readonly getTimesheetTool: GetTimesheetTool) {
    this.server = new Server(
      { name: 'jira-mcp', version: '1.0.0' },
      { capabilities: { tools: {} } },
    );

    this.registerHandlers();
  }

  private registerHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, () => ({
      tools: [this.getTimesheetTool.definition],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      if (name === 'get_timesheet') {
        return this.getTimesheetTool.handle(args);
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
