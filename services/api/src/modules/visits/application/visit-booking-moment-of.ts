import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { VisitBookingMoment } from '../domain/visit-booking-moment.type';

/** `now` with its Riyadh day and the day before, for the booking rules. */
export function visitBookingMomentOf(now: Date): VisitBookingMoment {
  const today = RiyadhCalendar.dateOf(now);
  return { now, today, yesterday: RiyadhCalendar.addDays(today, -1) };
}
