import type { OccasionDayBookings } from '../ports/occasion-day-bookings.port';

/** OccasionDayBookings in memory (unit tests only): set `booked` per day. */
export class InMemoryOccasionDayBookings implements OccasionDayBookings {
  constructor(public booked: Map<string, number> = new Map()) {}

  bookedBetween(
    from: string,
    to: string,
  ): Promise<ReadonlyMap<string, number>> {
    return Promise.resolve(
      new Map(
        [...this.booked].filter(
          ([date, carcasses]) => date >= from && date <= to && carcasses > 0,
        ),
      ),
    );
  }
}
