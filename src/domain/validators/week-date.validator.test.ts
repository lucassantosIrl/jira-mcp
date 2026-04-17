import { describe, it, expect } from 'vitest';
import {
  isFirstDayOfWeek,
  isValidWeekStartDate,
  parseLocalDate,
  addDays,
  formatLocalDate,
} from './week-date.validator.js';

describe('parseLocalDate', () => {
  it('should parse a valid YYYY-MM-DD string without UTC shift', () => {
    const date = parseLocalDate('2026-03-22');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2); // 0-indexed → March
    expect(date.getDate()).toBe(22);
  });

  it('should throw for an invalid date string', () => {
    expect(() => parseLocalDate('not-a-date')).toThrow('Invalid date format');
  });
});

describe('isFirstDayOfWeek', () => {
  it('should return true for a Sunday', () => {
    const sunday = new Date(2026, 2, 22); // March 22 2026 = Sunday
    expect(isFirstDayOfWeek(sunday)).toBe(true);
  });

  it('should return false for a Monday', () => {
    const monday = new Date(2026, 2, 23); // March 23 2026 = Monday
    expect(isFirstDayOfWeek(monday)).toBe(false);
  });

  it('should return false for a Saturday', () => {
    const saturday = new Date(2026, 2, 28); // March 28 2026 = Saturday
    expect(isFirstDayOfWeek(saturday)).toBe(false);
  });

  it('should return false for a Wednesday', () => {
    const wednesday = new Date(2026, 2, 25); // March 25 2026 = Wednesday
    expect(isFirstDayOfWeek(wednesday)).toBe(false);
  });
});

describe('isValidWeekStartDate', () => {
  it('should return true for a Sunday date string', () => {
    expect(isValidWeekStartDate('2026-03-22')).toBe(true);
  });

  it('should return true for another Sunday', () => {
    expect(isValidWeekStartDate('2026-03-29')).toBe(true);
  });

  it('should return false for a Monday date string', () => {
    expect(isValidWeekStartDate('2026-03-23')).toBe(false);
  });

  it('should return false for a Friday date string', () => {
    expect(isValidWeekStartDate('2026-03-27')).toBe(false);
  });

  it('should return false for a Saturday date string', () => {
    expect(isValidWeekStartDate('2026-03-28')).toBe(false);
  });
});

describe('addDays', () => {
  it('should add 6 days to compute end of week', () => {
    const start = parseLocalDate('2026-03-22');
    const end = addDays(start, 6);
    expect(formatLocalDate(end)).toBe('2026-03-28');
  });

  it('should cross month boundaries correctly', () => {
    const start = parseLocalDate('2026-03-29');
    const end = addDays(start, 6);
    expect(formatLocalDate(end)).toBe('2026-04-04');
  });

  it('should not mutate the original date', () => {
    const start = parseLocalDate('2026-03-22');
    addDays(start, 6);
    expect(start.getDate()).toBe(22);
  });
});

describe('formatLocalDate', () => {
  it('should zero-pad month and day', () => {
    const date = new Date(2026, 0, 5); // January 5
    expect(formatLocalDate(date)).toBe('2026-01-05');
  });

  it('should format a normal date correctly', () => {
    const date = new Date(2026, 2, 22);
    expect(formatLocalDate(date)).toBe('2026-03-22');
  });
});
