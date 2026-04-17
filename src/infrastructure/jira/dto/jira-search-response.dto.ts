export interface JiraIssueDto {
  id: string;
  key: string;
  fields?: {
    summary?: string;
  };
}

export interface JiraSearchResponseDto {
  issues: JiraIssueDto[];
  total: number;
  startAt: number;
  maxResults: number;
  nextPageToken?: string;
}

export interface JiraSearchRequestDto {
  jql: string;
  startAt?: number;
  maxResults?: number;
  nextPageToken?: string;
  fields?: string[];
}
