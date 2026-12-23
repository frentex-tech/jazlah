import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CalendarDate } from '@common/time/calendar-date.type';
import type { AdhaSeasonRow } from './adha-season-row.type';
import { toCalendarDate } from './to-calendar-date';

/**
 * Refuses to activate a season with no day or a day without a slot (ADHA_SEASON_NO_DAYS),
 * or whose last day is before `today` in Riyadh (ADHA_SEASON_ENDED; on the last day it
 * still activates).
 */
export function assertAdhaSeasonActivatable(
  season: AdhaSeasonRow,
  today: CalendarDate,
): void {
  if (
    season.days.length === 0 ||
    season.days.some((day) => day.slots.length === 0)
  ) {
    throw new AppError(ErrorCode.ADHA_SEASON_NO_DAYS);
  }
  const lastDay = season.days
    .map((day) => toCalendarDate(day.date))
    .reduce((a, b) => (a > b ? a : b));
  if (lastDay < today) throw new AppError(ErrorCode.ADHA_SEASON_ENDED);
}
