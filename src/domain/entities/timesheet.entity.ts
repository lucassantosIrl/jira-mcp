import type { WorklogEntry } from './worklog.entity.js';

export interface TimesheetResult {
  weekStartDate: string;
  weekEndDate: string;
  totalSeconds: number;
  byDay: Record<string, number>;
  entries: Omit<WorklogEntry, 'accountId'>[];
}
