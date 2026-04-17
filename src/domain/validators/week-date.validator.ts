/**
 * Parses a YYYY-MM-DD string as a local date (avoids UTC timezone shift from new Date("YYYY-MM-DD")).
 */
export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];

  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    isNaN(year) ||
    isNaN(month) ||
    isNaN(day)
  ) {
    throw new Error(`Invalid date format: "${dateStr}". Expected YYYY-MM-DD.`);
  }

  return new Date(year, month - 1, day);
}

/**
 * Returns true if the given date is a Sunday (day index 0 — first day of the week).
 */
export function isFirstDayOfWeek(date: Date): boolean {
  return date.getDay() === 0;
}

/**
 * Returns true if the given YYYY-MM-DD string represents a Sunday.
 */
export function isValidWeekStartDate(dateStr: string): boolean {
  const date = parseLocalDate(dateStr);
  return isFirstDayOfWeek(date);
}

/**
 * Adds the given number of days to a date and returns a new Date instance.
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Formats a Date object as a YYYY-MM-DD string using local time.
 */
export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
