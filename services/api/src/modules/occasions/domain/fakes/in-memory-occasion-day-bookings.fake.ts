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

  hold(date: string, carcasses: number, perDay: number): Promise<boolean> {
    const held = (this.booked.get(date) ?? 0) + carcasses;
    if (held > perDay) return Promise.resolve(false);
    this.booked.set(date, held);
    return Promise.resolve(true);
  }

  release(date: string, carcasses: number): Promise<void> {
    this.booked.set(
      date,
      Math.max(0, (this.booked.get(date) ?? 0) - carcasses),
    );
    return Promise.resolve();
  }
}
