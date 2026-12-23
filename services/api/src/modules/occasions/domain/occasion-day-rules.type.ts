import type { OccasionClosedDay } from './occasion-closed-day.type';
import type { OccasionFulfilment } from './occasion-fulfilment.type';

/**
 * What decides which event days can be chosen; the caller reads the clock, the operations
 * settings and the bookings, through `RiyadhCalendar`.
 */
export type OccasionDayRules = Readonly<{
  /**
   * The booking horizon: today (Riyadh) first, then each following day, `bookingHorizonDays`
   * days in all (`RiyadhCalendar.addDays`).
   */
  horizon: readonly string[];
  /** Minutes since Riyadh midnight now (`RiyadhCalendar.minuteOfDay`). */
  minuteOfDay: number;
  /** `ops.cutoffs.occasion.leadDays`. */
  leadDays: number;
  /** `ops.cutoffs.occasion.time` in minutes (`RiyadhCalendar.minutesOf`); null: no cut-off time. */
  cutoffMinute: number | null;
  closedDays: readonly OccasionClosedDay[];
  fulfilment: OccasionFulfilment;
  carcassesPerDay: number;
  /** Carcasses already held per day (`occasion_day_bookings`); a missing day holds none. */
  booked: ReadonlyMap<string, number>;
}>;
