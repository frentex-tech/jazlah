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
import { resolveVisitDay } from '../domain/resolve-visit-day';
import type { VisitSlotUnavailableReason } from '../domain/visit-slot-unavailable-reason.type';
import type { BookableVisitSlot } from './bookable-visit-slot.type';
import type { FindBookableVisitSlotQuery } from './find-bookable-visit-slot-query.type';
import { visitSlotStartsAt } from './visit-slot-starts-at';
import { visitWeekdayOf } from './visit-weekday-of';

/**
 * The slot a booking takes, as it is now (§5.2, D3), for the booking use cases: 422
 * VISIT_SLOT_NOT_AVAILABLE with `details.reason`, checked in this order: `not_offered`
 * (unknown, suspended or not offered vendor), `out_of_range` (before today or past the
 * horizon), `closed`, `no_slot` (no slot starts then), `too_soon` (starts within
 * `minLeadMinutes`). Seats are not checked here: the booking takes them atomically.
 */
@Injectable()
export class FindBookableVisitSlotUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE) private readonly schedule: VisitSchedule,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(query: FindBookableVisitSlotQuery): Promise<BookableVisitSlot> {
    const vendor = await this.schedule.vendor(query.vendorId);
    if (vendor === null || !isVisitsOffered(vendor)) refuse('not_offered');
    const now = this.clock.now();
    const settings = await this.schedule.settings();
    const ahead = RiyadhCalendar.daysBetween(
      RiyadhCalendar.dateOf(now),
      query.date,
    );
    if (ahead < 0 || ahead > settings.bookingHorizonDays)
      refuse('out_of_range');
    const day = resolveVisitDay(
      query.date,
      visitWeekdayOf(query.date),
      settings.defaultSlots,
      await this.schedule.overrides(query.vendorId, query.date, query.date),
    );
    if (day.closed) refuse('closed');
    const startMinute = RiyadhCalendar.minutesOf(query.start);
    const slot = day.slots.find((each) => each.startMinute === startMinute);
    if (slot === undefined) refuse('no_slot');
    const startsAt = visitSlotStartsAt(query.date, slot.startMinute);
    if (startsAt.getTime() < now.getTime() + settings.minLeadMinutes * 60_000)
      refuse('too_soon');
    return {
      vendor,
      settings,
      slot,
      startsAt,
      endsAt: visitSlotStartsAt(query.date, slot.endMinute),
    };
  }
}

function refuse(reason: VisitSlotUnavailableReason): never {
  throw new AppError(ErrorCode.VISIT_SLOT_NOT_AVAILABLE, {
    details: { reason },
  });
}
