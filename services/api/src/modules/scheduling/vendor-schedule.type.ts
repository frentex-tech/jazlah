import type { CalendarDate } from '@common/time/calendar-date.type';
import type { ClosedDay } from '@modules/settings';
import type { VendorWeek } from './vendor-week.type';

/** What the vendor sees of its own schedule: its week, and each day of the booking horizon from today. */
export type VendorSchedule = VendorWeek &
  Readonly<{
    /** The most `ordersPerDay` can be: the limit the admin set, else the platform's. */
    maxOrdersPerDay: number;
    days: Readonly<{
      date: CalendarDate;
      /** As the vendor set it; a day the platform closed stays closed to customers. */
      isOpen: boolean;
      /** Set for this one day, against the week. */
      isException: boolean;
      /** What the platform itself closed that day (operations settings); null: nothing. */
      platformClosed: ClosedDay['scope'] | null;
      ordersBooked: number;
      ordersLimit: number;
    }>[];
  }>;
