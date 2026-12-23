import type { CalendarDate } from '@common/time/calendar-date.type';

/** One order's place on a vendor's day: the order itself and its whole carcasses (0 for none). */
export type CapacityRequest = Readonly<{
  vendorId: string;
  date: CalendarDate;
  /** A whole number, zero or more. */
  carcasses: number;
  /**
   * An Adha order's slot (#131): the place is taken in the slot (`adha_slot_bookings`),
   * never on the day. Left out or null: the day.
   */
  adhaSlotId?: string | null;
}>;
