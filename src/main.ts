import 'dotenv/config';
import { loadConfig } from './infrastructure/config/env.config.js';
import { createHttpClient } from './infrastructure/http/http-client.js';
import { JiraRepository } from './infrastructure/jira/jira-repository.js';
import { GetWeeklyTimesheetUseCase } from './application/use-cases/get-weekly-timesheet/get-weekly-timesheet.use-case.js';
import { GetMyselfUseCase } from './application/use-cases/get-myself/get-myself.use-case.js';
import { GetTimesheetTool } from './presentation/mcp/tools/get-timesheet.tool.js';
import { GetMyselfTool } from './presentation/mcp/tools/get-myself.tool.js';
import { McpServer } from './presentation/mcp/mcp-server.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig();

  console.log(config);

  const httpClient = createHttpClient({
    baseURL: config.jira.baseUrl,
    authToken: config.jira.authToken,
    timeoutMs: config.http.timeoutMs,
    maxRetries: config.http.maxRetries,
    retryDelayMs: config.http.retryDelayMs,
  });

  const jiraRepository = new JiraRepository(httpClient, config.jiraRepository);
  const getWeeklyTimesheetUseCase = new GetWeeklyTimesheetUseCase(jiraRepository);
  const getMyselfUseCase = new GetMyselfUseCase(jiraRepository);
  const getTimesheetTool = new GetTimesheetTool(getWeeklyTimesheetUseCase);
  const getMyselfTool = new GetMyselfTool(getMyselfUseCase);
  const mcpServer = new McpServer(getTimesheetTool, getMyselfTool);

  await mcpServer.start();
}

bootstrap().catch((error) => {
  console.error('[MCP] Fatal startup error:', error);
  process.exit(1);
});
