import type { WorklogEntry } from '../../domain/entities/worklog.entity.js';

export interface GetWorklogsParams {
  accountId: string;
  startDate: string;
  endDate: string;
}

export interface IJiraRepository {
  getWorklogs(params: GetWorklogsParams): Promise<WorklogEntry[]>;
}
