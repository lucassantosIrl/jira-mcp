import { DomainError } from './domain.error.js';

export class InvalidWeekStartDateError extends DomainError {
  readonly code = 'INVALID_WEEK_START_DATE';

  constructor() {
    super('Invalid weekStartDate. The provided date must be the first date of the week.');
  }
}
