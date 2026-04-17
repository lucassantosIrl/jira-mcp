import type { TimesheetResult } from '../../../domain/entities/timesheet.entity.js';

export interface GetWeeklyTimesheetInput {
  accountId: string;
  weekStartDate: string;
}

export type GetWeeklyTimesheetOutput = TimesheetResult;
