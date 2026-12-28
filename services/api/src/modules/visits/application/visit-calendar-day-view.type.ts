import type { VisitDaySource } from '../domain/visit-day-source.type';
import type { VisitCalendarSlotView } from './visit-calendar-slot-view.type';

/** A day of the vendor calendar (§5.3). */
export type VisitCalendarDayView = Readonly<{
  date: string;
  source: VisitDaySource;
  closed: boolean;
  slots: readonly VisitCalendarSlotView[];
  /** Active bookings whose start is not a slot of the day any more (D4). */
  keptBookings: number;
  /** Active bookings that reached `booked`, kept ones included. */
  bookings: number;
}>;
