import { describe, it, expect, vi } from 'vitest';
import { GetTimesheetTool } from './get-timesheet.tool.js';
import { InvalidWeekStartDateError } from '../../../domain/errors/invalid-week-start-date.error.js';
import { JiraApiError } from '../../../domain/errors/jira-api.error.js';
import type { GetWeeklyTimesheetUseCase } from '../../../application/use-cases/get-weekly-timesheet/get-weekly-timesheet.use-case.js';
import type { TimesheetResult } from '../../../domain/entities/timesheet.entity.js';

const sampleResult: TimesheetResult = {
  weekStartDate: '2026-03-22',
  weekEndDate: '2026-03-28',
  totalSeconds: 3600,
  byDay: { '2026-03-22': 3600 },
  entries: [
    { issue: 'EON-1175', summary: 'Example', date: '2026-03-22', timeSpentSeconds: 3600 },
  ],
};

function makeMockUseCase(
  implementation: () => Promise<TimesheetResult> = () => Promise.resolve(sampleResult),
): GetWeeklyTimesheetUseCase {
  return {
    execute: vi.fn().mockImplementation(implementation),
  } as unknown as GetWeeklyTimesheetUseCase;
}

describe('GetTimesheetTool', () => {
  describe('input validation', () => {
    it('should return an error response when accountId is missing', async () => {
      const tool = new GetTimesheetTool(makeMockUseCase());
      const result = await tool.handle({ weekStartDate: '2026-03-22' });

      expect(result.isError).toBe(true);
      const firstContent = result.content[0] as { type: string; text: string } | undefined;
      expect(firstContent?.text).toContain('accountId');
    });

    it('should return an error response when weekStartDate format is invalid', async () => {
      const tool = new GetTimesheetTool(makeMockUseCase());
      const result = await tool.handle({ accountId: 'abc123', weekStartDate: '22-03-2026' });

      expect(result.isError).toBe(true);
      const firstContent = result.content[0] as { type: string; text: string } | undefined;
      expect(firstContent?.text).toContain('YYYY-MM-DD');
    });

    it('should return an error response when input is null', async () => {
      const tool = new GetTimesheetTool(makeMockUseCase());
      const result = await tool.handle(null);

      expect(result.isError).toBe(true);
    });
  });

  describe('successful execution', () => {
    it('should return JSON result on success', async () => {
      const tool = new GetTimesheetTool(makeMockUseCase());
      const result = await tool.handle({ accountId: 'abc123', weekStartDate: '2026-03-22' });

      expect(result.isError).toBeUndefined();
      const firstContent = result.content[0] as { type: string; text: string } | undefined;
      const parsed = JSON.parse(firstContent?.text ?? '{}') as TimesheetResult;
      expect(parsed.weekStartDate).toBe('2026-03-22');
      expect(parsed.totalSeconds).toBe(3600);
    });
  });

  describe('error handling', () => {
    it('should return a friendly error for InvalidWeekStartDateError', async () => {
      const useCase = makeMockUseCase(() => Promise.reject(new InvalidWeekStartDateError()));
      const tool = new GetTimesheetTool(useCase);
      const result = await tool.handle({ accountId: 'abc123', weekStartDate: '2026-03-22' });

      expect(result.isError).toBe(true);
      const firstContent = result.content[0] as { type: string; text: string } | undefined;
      const parsed = JSON.parse(firstContent?.text ?? '{}') as { error: string };
      expect(parsed.error).toContain('first date of the week');
    });

    it('should return a Jira API error message for JiraApiError', async () => {
      const useCase = makeMockUseCase(() =>
        Promise.reject(new JiraApiError('Unauthorized', 401)),
      );
      const tool = new GetTimesheetTool(useCase);
      const result = await tool.handle({ accountId: 'abc123', weekStartDate: '2026-03-22' });

      expect(result.isError).toBe(true);
      const firstContent = result.content[0] as { type: string; text: string } | undefined;
      const parsed = JSON.parse(firstContent?.text ?? '{}') as { error: string };
      expect(parsed.error).toContain('HTTP 401');
    });

    it('should return a generic error for unexpected errors', async () => {
      const useCase = makeMockUseCase(() =>
        Promise.reject(new Error('Something went wrong')),
      );
      const tool = new GetTimesheetTool(useCase);
      const result = await tool.handle({ accountId: 'abc123', weekStartDate: '2026-03-22' });

      expect(result.isError).toBe(true);
      const firstContent = result.content[0] as { type: string; text: string } | undefined;
      const parsed = JSON.parse(firstContent?.text ?? '{}') as { error: string };
      expect(parsed.error).toContain('Something went wrong');
    });
  });

  describe('tool definition', () => {
    it('should expose the correct tool name', () => {
      const tool = new GetTimesheetTool(makeMockUseCase());
      expect(tool.definition.name).toBe('get_timesheet');
    });

    it('should require accountId and weekStartDate', () => {
      const tool = new GetTimesheetTool(makeMockUseCase());
      const schema = tool.definition.inputSchema as { required?: string[] };
      expect(schema.required).toEqual(['accountId', 'weekStartDate']);
    });
  });
});

