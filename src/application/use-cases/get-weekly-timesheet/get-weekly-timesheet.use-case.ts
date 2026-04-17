import { InvalidWeekStartDateError } from '../../../domain/errors/invalid-week-start-date.error.js';
import {
  isValidWeekStartDate,
  parseLocalDate,
  addDays,
  formatLocalDate,
} from '../../../domain/validators/week-date.validator.js';
import type { IJiraRepository } from '../../ports/jira-repository.port.js';
import type {
  GetWeeklyTimesheetInput,
  GetWeeklyTimesheetOutput,
} from './get-weekly-timesheet.dto.js';

export class GetWeeklyTimesheetUseCase {
  constructor(private readonly jiraRepository: IJiraRepository) {}

  async execute(input: GetWeeklyTimesheetInput): Promise<GetWeeklyTimesheetOutput> {
    this.validateWeekStartDate(input.weekStartDate);

    const { startDate, endDate } = this.calculateWeekRange(input.weekStartDate);

    const worklogs = await this.jiraRepository.getWorklogs({
      accountId: input.accountId,
      startDate,
      endDate,
    });

    return this.aggregateWorklogs(startDate, endDate, worklogs);
  }

  private validateWeekStartDate(weekStartDate: string): void {
    if (!isValidWeekStartDate(weekStartDate)) {
      throw new InvalidWeekStartDateError();
    }
  }

  private calculateWeekRange(weekStartDate: string): { startDate: string; endDate: string } {
    const startDateObj = parseLocalDate(weekStartDate);
    const endDateObj = addDays(startDateObj, 6);

    return {
      startDate: formatLocalDate(startDateObj),
      endDate: formatLocalDate(endDateObj),
    };
  }

  private aggregateWorklogs(
    startDate: string,
    endDate: string,
    worklogs: Array<{
      issue: string;
      summary: string;
      date: string;
      timeSpentSeconds: number;
      accountId: string;
    }>,
  ): GetWeeklyTimesheetOutput {
    const byDay: Record<string, number> = {};
    let totalSeconds = 0;

    const entries = worklogs.map(({ issue, summary, date, timeSpentSeconds }) => {
      totalSeconds += timeSpentSeconds;
      byDay[date] = (byDay[date] ?? 0) + timeSpentSeconds;
      return { issue, summary, date, timeSpentSeconds };
    });

    return {
      weekStartDate: startDate,
      weekEndDate: endDate,
      totalSeconds,
      byDay,
      entries,
    };
  }
}
