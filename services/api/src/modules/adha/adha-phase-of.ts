import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { AdhaPhase } from './adha-phase.type';
import type { AdhaSeasonRow } from './adha-season-row.type';
import { toCalendarDate } from './to-calendar-date';

/**
 * The season's phase at `now` (contract §2.3), the first that applies: inactive or
 * before `bookingOpensAt` is `closed`; before `earlyBookingEndsAt` is `early`; up to the
 * end of `lastBookingDate` in Riyadh is `direct`; after it `closed`. The `adha` flag is
 * the caller's: every route reading this is behind it.
 */
export function adhaPhaseOf(
  season: Pick<
    AdhaSeasonRow,
    'isActive' | 'bookingOpensAt' | 'earlyBookingEndsAt' | 'lastBookingDate'
  >,
  now: Date,
): AdhaPhase {
  if (!season.isActive || now < season.bookingOpensAt) return 'closed';
  if (season.earlyBookingEndsAt !== null && now < season.earlyBookingEndsAt)
    return 'early';
  return RiyadhCalendar.dateOf(now) <= toCalendarDate(season.lastBookingDate)
    ? 'direct'
    : 'closed';
}
