import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { isVisitsOffered } from '../domain/is-visits-offered';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { VISIT_SEATS, type VisitSeats } from '../domain/ports/visit-seats.port';
import { resolveVisitDay } from '../domain/resolve-visit-day';
import type { PublicVisitSlotsView } from './public-visit-slots-view.type';
import { refuseVisitFields } from './refuse-visit-fields';
import { visitDaysBetween } from './visit-days-between';
import { visitSlotStartsAt } from './visit-slot-starts-at';
import { visitWeekdayOf } from './visit-weekday-of';

const DEFAULT_DAYS = 14;
const MAX_DAYS = 31;

/**
 * A vendor's bookable days (§5.1, §3.1): `from` defaults to today (Riyadh), `to` to
 * `from` + 13, at most 31 days (VALIDATION_FAILED on `to`: `minRange`, `maxRange`);
 * days before today or past the horizon are left out, and so are slots starting within
 * `minLeadMinutes`. Seats left come from the slot counters. NOT_FOUND alike for an
 * unknown, suspended or not offered vendor.
 */
@Injectable()
export class GetPublicVisitSlotsUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE) private readonly schedule: VisitSchedule,
    @Inject(VISIT_SEATS) private readonly seats: Pick<VisitSeats, 'loads'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    vendorId: string,
    range: Readonly<{ from: string | null; to: string | null }>,
  ): Promise<PublicVisitSlotsView> {
    const now = this.clock.now();
    const today = RiyadhCalendar.dateOf(now);
    const from = range.from ?? today;
    const to = range.to ?? RiyadhCalendar.addDays(from, DEFAULT_DAYS - 1);
    const span = RiyadhCalendar.daysBetween(from, to) + 1;
    if (span < 1)
      refuseVisitFields([{ field: 'to', constraints: ['minRange'] }]);
    if (span > MAX_DAYS)
      refuseVisitFields([{ field: 'to', constraints: ['maxRange'] }]);
    const vendor = await this.schedule.vendor(vendorId);
    if (vendor === null || !isVisitsOffered(vendor))
      throw new AppError(ErrorCode.NOT_FOUND);
    const settings = await this.schedule.settings();
    const first = from < today ? today : from;
    const horizon = RiyadhCalendar.addDays(today, settings.bookingHorizonDays);
    const last = to > horizon ? horizon : to;
    const [overrides, loads] =
      first > last
        ? [[], []]
        : await Promise.all([
            this.schedule.overrides(vendorId, first, last),
            this.seats.loads(vendorId, first, last),
          ]);
    const taken = new Map(
      loads.map((load) => [
        `${load.date}|${load.startMinute}`,
        load.visitorsBooked,
      ]),
    );
    const earliest = now.getTime() + settings.minLeadMinutes * 60_000;
    return {
      vendor,
      maxVisitorsPerBooking: settings.maxVisitorsPerBooking,
      days: visitDaysBetween(first, last).map((date) => {
        const day = resolveVisitDay(
          date,
          visitWeekdayOf(date),
          settings.defaultSlots,
          overrides,
        );
        return {
          date,
          closed: day.closed,
          slots: day.slots
            .filter(
              (slot) =>
                visitSlotStartsAt(date, slot.startMinute).getTime() >= earliest,
            )
            .map((slot) => ({
              slot,
              remaining: Math.max(
                0,
                slot.capacity - (taken.get(`${date}|${slot.startMinute}`) ?? 0),
              ),
            })),
        };
      }),
    };
  }
}
