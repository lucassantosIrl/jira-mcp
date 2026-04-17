import type { AxiosInstance } from 'axios';
import { JiraApiError } from '../../domain/errors/jira-api.error.js';
import type { WorklogEntry } from '../../domain/entities/worklog.entity.js';
import type { IJiraRepository, GetWorklogsParams } from '../../application/ports/jira-repository.port.js';
import { runWithConcurrency } from '../concurrency/run-with-concurrency.js';
import type { JiraSearchRequestDto, JiraSearchResponseDto } from './dto/jira-search-response.dto.js';
import type { JiraWorklogResponseDto } from './dto/jira-worklog-response.dto.js';

export interface JiraRepositoryConfig {
  searchPageSize?: number;
  worklogPageSize?: number;
  fetchConcurrency?: number;
}

export class JiraRepository implements IJiraRepository {
  private readonly searchPageSize: number;
  private readonly worklogPageSize: number;
  private readonly fetchConcurrency: number;

  constructor(
    private readonly httpClient: AxiosInstance,
    config: JiraRepositoryConfig = {},
  ) {
    this.searchPageSize = config.searchPageSize ?? 50;
    this.worklogPageSize = config.worklogPageSize ?? 100;
    this.fetchConcurrency = config.fetchConcurrency ?? 5;
  }

  async getWorklogs(params: GetWorklogsParams): Promise<WorklogEntry[]> {
    const issues = await this.fetchIssuesByWorklogAuthor(params);

    if (issues.length === 0) {
      return [];
    }

    const startedAfterMs = this.toStartOfDayMs(params.startDate);
    const startedBeforeMs = this.toEndOfDayMs(params.endDate);

    const worklogsByIssue = await runWithConcurrency(
      issues,
      this.fetchConcurrency,
      ({ key, summary }) =>
        this.fetchWorklogsForIssue(key, summary, startedAfterMs, startedBeforeMs),
    );

    return worklogsByIssue
      .flat()
      .filter((entry) => entry.accountId === params.accountId);
  }

  private async fetchIssuesByWorklogAuthor(
    params: GetWorklogsParams,
  ): Promise<Array<{ key: string; summary: string }>> {
    let jql = [
      `worklogAuthor = "${params.accountId}"`,
      `worklogDate >= "${params.startDate}"`,
      `worklogDate <= "${params.endDate}"`,
    ].join(' AND ');
    jql += ' ORDER BY worklogDate ASC ';

    const issues: Array<{ key: string; summary: string }> = [];
    let nextPageToken: string | undefined;

    do {
      const body: JiraSearchRequestDto = {
        jql,
        maxResults: this.searchPageSize,
        fields: ['key', 'summary'],
        ...(nextPageToken ? { nextPageToken } : {}),
      };

      const response = await this.post<JiraSearchResponseDto>(
        '/rest/api/3/search/jql',
        body,
      );

      for (const issue of response.issues) {
        issues.push({
          key: issue.key,
          summary: issue.fields?.summary ?? '',
        });
      }

      nextPageToken = response.nextPageToken;
    } while (nextPageToken);

    return issues;
  }

  private async fetchWorklogsForIssue(
    issueKey: string,
    summary: string,
    startedAfterMs: number,
    startedBeforeMs: number,
  ): Promise<WorklogEntry[]> {
    const entries: WorklogEntry[] = [];
    let startAt = 0;
    let hasMore = true;

    while (hasMore) {
      const response = await this.get<JiraWorklogResponseDto>(
        `/rest/api/3/issue/${issueKey}/worklog`,
        {
          startedAfter: startedAfterMs,
          startedBefore: startedBeforeMs,
          startAt,
          maxResults: this.worklogPageSize,
        },
      );

      for (const worklog of response.worklogs) {
        entries.push({
          issue: issueKey,
          summary,
          date: worklog.started.substring(0, 10),
          timeSpentSeconds: worklog.timeSpentSeconds,
          accountId: worklog.author.accountId,
        });
      }

      hasMore = startAt + response.worklogs.length < response.total;
      startAt = hasMore ? startAt + response.worklogs.length : response.total;
    }

    return entries;
  }

  private async post<TResponse>(path: string, body: unknown): Promise<TResponse> {
    try {
      const response = await this.httpClient.post<TResponse>(path, body);
      return response.data;
    } catch (error) {
      throw this.wrapError(error, `POST ${path}`);
    }
  }

  private async get<TResponse>(path: string, params?: Record<string, unknown>): Promise<TResponse> {
    try {
      const response = await this.httpClient.get<TResponse>(path, { params });
      return response.data;
    } catch (error) {
      throw this.wrapError(error, `GET ${path}`);
    }
  }

  private wrapError(error: unknown, context: string): JiraApiError {
    if (error instanceof JiraApiError) return error;

    if (this.isAxiosError(error)) {
      const status = error.response?.status;
      const message = `Jira API request failed [${context}]: ${error.message}`;
      return new JiraApiError(message, status, error.response?.data);
    }

    const message = error instanceof Error ? error.message : String(error);
    return new JiraApiError(`Unexpected error [${context}]: ${message}`);
  }

  private isAxiosError(error: unknown): error is {
    message: string;
    response?: { status: number; data: unknown };
  } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'isAxiosError' in error &&
      (error as { isAxiosError: unknown }).isAxiosError === true
    );
  }

  /** Converts YYYY-MM-DD to Unix timestamp (ms) at 00:00:00.000 local time */
  private toStartOfDayMs(dateStr: string): number {
    const [year, month, day] = dateStr.split('-').map(Number) as [number, number, number];
    return new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
  }

  /** Converts YYYY-MM-DD to Unix timestamp (ms) at 23:59:59.999 local time */
  private toEndOfDayMs(dateStr: string): number {
    const [year, month, day] = dateStr.split('-').map(Number) as [number, number, number];
    return new Date(year, month - 1, day, 23, 59, 59, 999).getTime();
  }
}
