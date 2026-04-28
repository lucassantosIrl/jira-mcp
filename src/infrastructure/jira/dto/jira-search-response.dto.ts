export interface JiraIssueDto {
  id: string;
  key: string;
  fields?: {
    summary?: string;
  };
}

export interface JiraSearchResponseDto {
  issues: JiraIssueDto[];
  isLast?: boolean;
  nextPageToken?: string;
}

export interface JiraSearchRequestDto {
  jql: string;
  maxResults?: number;
  nextPageToken?: string;
  fields?: string[];
}
