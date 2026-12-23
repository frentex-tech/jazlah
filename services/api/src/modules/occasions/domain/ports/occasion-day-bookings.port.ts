export const OCCASION_DAY_BOOKINGS = Symbol('OCCASION_DAY_BOOKINGS');

/** The carcasses held per event day (`occasion_day_bookings`), read for availability; the hold is #122's. */
export interface OccasionDayBookings {
  /** Carcasses held on each day from `from` to `to` (`yyyy-MM-dd`, both included); days holding none are left out. */
  bookedBetween(from: string, to: string): Promise<ReadonlyMap<string, number>>;
}
