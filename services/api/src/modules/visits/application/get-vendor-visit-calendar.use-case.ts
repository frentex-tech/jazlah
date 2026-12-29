import { Inject, Injectable } from '@nestjs/common';
import { countKeptVisitBookings } from '../domain/count-kept-visit-bookings';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { VISIT_SEATS, type VisitSeats } from '../domain/ports/visit-seats.port';
import { resolveVisitDay } from '../domain/resolve-visit-day';
import { assertVisitsEnabled } from './assert-visits-enabled';
import type { VisitCalendarDayView } from './visit-calendar-day-view.type';
import { visitDaysBetween } from './visit-days-between';
import { visitWeekdayOf } from './visit-weekday-of';

/**
 * The vendor's calendar from `from` to `to` (§5.3; the DTO keeps it to 31 days, the past
 * allowed): each day's slots (D3) with seats from the slot counters, the kept bookings
 * and the bookings that reached `booked`. 403 VISITS_NOT_ENABLED unless enabled.
 */
@Injectable()
export class GetVendorVisitCalendarUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE) private readonly schedule: VisitSchedule,
    @Inject(VISIT_SEATS) private readonly seats: VisitSeats,
  ) {}

  async execute(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<VisitCalendarDayView[]> {
    await assertVisitsEnabled(this.schedule, vendorId);
    const [settings, overrides, loads, bookings] = await Promise.all([
      this.schedule.settings(),
      this.schedule.overrides(vendorId, from, to),
      this.seats.loads(vendorId, from, to),
      this.seats.activeBookings(vendorId, from, to),
    ]);
    const taken = new Map(
      loads.map((load) => [
        `${load.date}|${load.startMinute}`,
        load.visitorsBooked,
      ]),
    );
    return visitDaysBetween(from, to).map((date) => {
      const day = resolveVisitDay(
        date,
        visitWeekdayOf(date),
        settings.defaultSlots,
        overrides,
      );
      return {
        date,
        source: day.source,
        closed: day.closed,
        slots: day.slots.map((slot) => {
          const booked = taken.get(`${date}|${slot.startMinute}`) ?? 0;
          return {
            slot,
            booked,
            remaining: Math.max(0, slot.capacity - booked),
          };
        }),
        keptBookings: countKeptVisitBookings(date, day.slots, bookings),
        bookings: bookings
          .filter((row) => row.date === date)
          .reduce((sum, row) => sum + row.reachedBooked, 0),
      };
    });
  }
}
