import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { FEED_BUY_REQUEST_LIMITS } from '../domain/feed-buy-request-limits.constants';

/** VALIDATION_FAILED on `neededBy` (constraint `withinHorizon`) unless it is today to today + 60 days in Riyadh (feed.md §4.5). */
export function assertNeededBy(neededBy: CalendarDate, now: Date): void {
  const today = RiyadhCalendar.dateOf(now);
  const last = RiyadhCalendar.addDays(
    today,
    FEED_BUY_REQUEST_LIMITS.neededByMaxDays,
  );
  if (neededBy < today || neededBy > last) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'neededBy', constraints: ['withinHorizon'] }],
    });
  }
}
