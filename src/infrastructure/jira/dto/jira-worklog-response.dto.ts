export interface JiraWorklogAuthorDto {
  accountId: string;
  displayName: string;
}

export interface JiraWorklogDto {
  id: string;
  author: JiraWorklogAuthorDto;
  started: string;
  timeSpentSeconds: number;
  issueId: string;
}

export interface JiraWorklogResponseDto {
  startAt: number;
  maxResults: number;
  total: number;
  worklogs: JiraWorklogDto[];
}
