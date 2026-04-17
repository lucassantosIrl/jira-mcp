import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetWeeklyTimesheetUseCase } from './get-weekly-timesheet.use-case.js';
import { InvalidWeekStartDateError } from '../../../domain/errors/invalid-week-start-date.error.js';
import type { IJiraRepository } from '../../ports/jira-repository.port.js';
import type { WorklogEntry } from '../../../domain/entities/worklog.entity.js';

function makeMockRepository(worklogs: WorklogEntry[] = []): IJiraRepository {
  return {
    getWorklogs: vi.fn().mockResolvedValue(worklogs),
  };
}

describe('GetWeeklyTimesheetUseCase', () => {
  describe('week start date validation', () => {
    it('should throw InvalidWeekStartDateError when date is not a Sunday', async () => {
      const useCase = new GetWeeklyTimesheetUseCase(makeMockRepository());

      await expect(
        useCase.execute({ accountId: 'abc123', weekStartDate: '2026-03-23' }), // Monday
      ).rejects.toThrow(InvalidWeekStartDateError);
    });

    it('should throw with the correct error message', async () => {
      const useCase = new GetWeeklyTimesheetUseCase(makeMockRepository());

      await expect(
        useCase.execute({ accountId: 'abc123', weekStartDate: '2026-03-25' }), // Wednesday
      ).rejects.toThrow('Invalid weekStartDate. The provided date must be the first date of the week.');
    });

    it('should NOT throw when date is a Sunday', async () => {
      const useCase = new GetWeeklyTimesheetUseCase(makeMockRepository());

      await expect(
        useCase.execute({ accountId: 'abc123', weekStartDate: '2026-03-22' }), // Sunday
      ).resolves.not.toThrow();
    });
  });

  describe('week range calculation', () => {
    it('should compute endDate as weekStartDate + 6 days', async () => {
      const useCase = new GetWeeklyTimesheetUseCase(makeMockRepository());

      const result = await useCase.execute({
        accountId: 'abc123',
        weekStartDate: '2026-03-22',
      });

      expect(result.weekStartDate).toBe('2026-03-22');
      expect(result.weekEndDate).toBe('2026-03-28');
    });

    it('should handle month boundary correctly', async () => {
      const useCase = new GetWeeklyTimesheetUseCase(makeMockRepository());

      const result = await useCase.execute({
        accountId: 'abc123',
        weekStartDate: '2026-03-29',
      });

      expect(result.weekStartDate).toBe('2026-03-29');
      expect(result.weekEndDate).toBe('2026-04-04');
    });

    it('should pass correct startDate and endDate to the repository', async () => {
      const repo = makeMockRepository();
      const useCase = new GetWeeklyTimesheetUseCase(repo);

      await useCase.execute({ accountId: 'abc123', weekStartDate: '2026-03-22' });

      expect(repo.getWorklogs).toHaveBeenCalledWith({
        accountId: 'abc123',
        startDate: '2026-03-22',
        endDate: '2026-03-28',
      });
    });
  });

  describe('worklog aggregation', () => {
    const sampleWorklogs: WorklogEntry[] = [
      {
        issue: 'EON-1175',
        summary: 'Task A',
        date: '2026-03-22',
        timeSpentSeconds: 3600,
        accountId: 'abc123',
      },
      {
        issue: 'EON-1176',
        summary: 'Task B',
        date: '2026-03-22',
        timeSpentSeconds: 1800,
        accountId: 'abc123',
      },
      {
        issue: 'EON-1177',
        summary: 'Task C',
        date: '2026-03-24',
        timeSpentSeconds: 7200,
        accountId: 'abc123',
      },
    ];

    let useCase: GetWeeklyTimesheetUseCase;

    beforeEach(() => {
      useCase = new GetWeeklyTimesheetUseCase(makeMockRepository(sampleWorklogs));
    });

    it('should sum totalSeconds across all worklogs', async () => {
      const result = await useCase.execute({
        accountId: 'abc123',
        weekStartDate: '2026-03-22',
      });

      expect(result.totalSeconds).toBe(3600 + 1800 + 7200);
    });

    it('should group seconds by day', async () => {
      const result = await useCase.execute({
        accountId: 'abc123',
        weekStartDate: '2026-03-22',
      });

      expect(result.byDay).toEqual({
        '2026-03-22': 5400, // 3600 + 1800
        '2026-03-24': 7200,
      });
    });

    it('should include entries without the accountId field', async () => {
      const result = await useCase.execute({
        accountId: 'abc123',
        weekStartDate: '2026-03-22',
      });

      expect(result.entries).toEqual([
        { issue: 'EON-1175', summary: 'Task A', date: '2026-03-22', timeSpentSeconds: 3600 },
        { issue: 'EON-1176', summary: 'Task B', date: '2026-03-22', timeSpentSeconds: 1800 },
        { issue: 'EON-1177', summary: 'Task C', date: '2026-03-24', timeSpentSeconds: 7200 },
      ]);
    });

    it('should return zero totalSeconds when no worklogs exist', async () => {
      const emptyUseCase = new GetWeeklyTimesheetUseCase(makeMockRepository([]));
      const result = await emptyUseCase.execute({
        accountId: 'abc123',
        weekStartDate: '2026-03-22',
      });

      expect(result.totalSeconds).toBe(0);
      expect(result.entries).toHaveLength(0);
      expect(result.byDay).toEqual({});
    });
  });

  describe('fail fast behaviour', () => {
    it('should not call the repository when weekStartDate is invalid', async () => {
      const repo = makeMockRepository();
      const useCase = new GetWeeklyTimesheetUseCase(repo);

      await expect(
        useCase.execute({ accountId: 'abc123', weekStartDate: '2026-03-24' }),
      ).rejects.toThrow(InvalidWeekStartDateError);

      expect(repo.getWorklogs).not.toHaveBeenCalled();
    });
  });
});
