import type { VisitWeekSlots } from './visit-week-slots.type';

/** The admin's visit settings (visits.md §8). */
export type VisitSettings = Readonly<{
  defaultSlots: VisitWeekSlots;
  maxVisitorsPerBooking: number;
  bookingHorizonDays: number;
  minLeadMinutes: number;
  depositPayHours: number;
}>;
