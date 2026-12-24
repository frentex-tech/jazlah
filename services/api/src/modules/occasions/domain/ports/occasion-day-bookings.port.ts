export const OCCASION_DAY_BOOKINGS = Symbol('OCCASION_DAY_BOOKINGS');

/** The carcasses held per event day (`occasion_day_bookings`): read for availability, held at the first payment (#122). */
export interface OccasionDayBookings {
  /** Carcasses held on each day from `from` to `to` (`yyyy-MM-dd`, both included); days holding none are left out. */
  bookedBetween(from: string, to: string): Promise<ReadonlyMap<string, number>>;

  /**
   * Holds `carcasses` on `date` if the day then holds at most `perDay` (one conditional
   * write, so of two holds for the last places one wins). Whether it was held.
   */
  hold(date: string, carcasses: number, perDay: number): Promise<boolean>;

  /** Gives `carcasses` of `date` back, never below zero. */
  release(date: string, carcasses: number): Promise<void>;
}
