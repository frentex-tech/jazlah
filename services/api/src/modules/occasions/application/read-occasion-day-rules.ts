import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OccasionFulfilment } from '../domain/occasion-fulfilment.type';
import type { OccasionDayBookings } from '../domain/ports/occasion-day-bookings.port';
import type { OccasionOperationsSource } from '../domain/ports/occasion-operations.port';
import type { OccasionSettingsRepository } from '../domain/ports/occasion-settings.repository.port';
import type { OccasionDayRulesView } from './occasion-day-rules-view.type';

/**
 * What decides the event days of a fulfilment at `now` (`computeOccasionDays`,
 * `checkOccasionDay`): the horizon from today in Riyadh, `bookingHorizonDays` days, the
 * occasion cut-off and the closed days of the operations settings, `carcassesPerDay`, and
 * the carcasses already held on those days.
 */
export async function readOccasionDayRules(
  sources: Readonly<{
    operations: OccasionOperationsSource;
    settings: Pick<OccasionSettingsRepository, 'get'>;
    bookings: OccasionDayBookings;
  }>,
  fulfilment: OccasionFulfilment,
  now: Date,
): Promise<OccasionDayRulesView> {
  const [operations, settings] = await Promise.all([
    sources.operations.current(),
    sources.settings.get(),
  ]);
  const today = RiyadhCalendar.dateOf(now);
  const horizon = Array.from(
    { length: operations.bookingHorizonDays },
    (_, i) => RiyadhCalendar.addDays(today, i),
  );
  const last = horizon.at(-1);
  const booked =
    last === undefined
      ? new Map<string, number>()
      : await sources.bookings.bookedBetween(today, last);
  return {
    operations,
    settings,
    rules: {
      horizon,
      minuteOfDay: RiyadhCalendar.minuteOfDay(now),
      leadDays: operations.leadDays,
      cutoffMinute:
        operations.cutoffTime === null
          ? null
          : RiyadhCalendar.minutesOf(operations.cutoffTime),
      closedDays: operations.closedDays,
      fulfilment,
      carcassesPerDay: settings.carcassesPerDay,
      booked,
    },
  };
}
