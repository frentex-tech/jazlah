import type { CalendarDate } from '@common/time/calendar-date.type';
import type { DayBooking } from './day-booking.type';
import type { VendorDailyLimits } from './vendor-daily-limits.type';

/** A vendor's daily limits and every day of the booking horizon from today, with its own limits and bookings. */
export type VendorCapacity = VendorDailyLimits &
  Readonly<{
    vendorId: string;
    /** What the vendor set for itself. */
    vendorOrdersPerDay: number | null;
    days: (Omit<DayBooking, 'isClosedByVendor'> &
      Readonly<{ date: CalendarDate; isVendorClosed: boolean }>)[];
  }>;
