function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnvNumber(key: string, defaultValue: number): number {
  const raw = process.env[key];
  if (!raw) return defaultValue;
  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

export interface AppConfig {
  jira: {
    baseUrl: string;
    userEmail: string;
    apiToken: string;
    authToken: string;
  };
  http: {
    timeoutMs: number;
    maxRetries: number;
    retryDelayMs: number;
  };
  jiraRepository: {
    searchPageSize: number;
    worklogPageSize: number;
    fetchConcurrency: number;
  };
}

export function loadConfig(): AppConfig {
  const jiraBaseUrl = requireEnv('JIRA_BASE_URL');
  const jiraUserEmail = requireEnv('JIRA_USER_EMAIL');
  const jiraApiToken = requireEnv('JIRA_API_TOKEN');

  const authToken = Buffer.from(`${jiraUserEmail}:${jiraApiToken}`).toString('base64');

  return {
    jira: {
      baseUrl: jiraBaseUrl,
      userEmail: jiraUserEmail,
      apiToken: jiraApiToken,
      authToken,
    },
    http: {
      timeoutMs: optionalEnvNumber('HTTP_TIMEOUT_MS', 30_000),
      maxRetries: optionalEnvNumber('HTTP_MAX_RETRIES', 3),
      retryDelayMs: optionalEnvNumber('HTTP_RETRY_DELAY_MS', 1_000),
    },
    jiraRepository: {
      searchPageSize: optionalEnvNumber('JIRA_SEARCH_PAGE_SIZE', 50),
      worklogPageSize: optionalEnvNumber('JIRA_WORKLOG_PAGE_SIZE', 100),
      fetchConcurrency: optionalEnvNumber('WORKLOG_FETCH_CONCURRENCY', 5),
    },
  };
}
