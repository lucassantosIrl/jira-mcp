export class JiraApiError extends Error {
  readonly code = 'JIRA_API_ERROR';

  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'JiraApiError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
