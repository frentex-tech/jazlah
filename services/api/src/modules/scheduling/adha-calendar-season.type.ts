import type { CalendarDate } from '@common/time/calendar-date.type';
import type { AdhaCalendarDay } from './adha-calendar-day.type';

/** The active Eid al-Adha season as scheduling reads it (AdhaCalendar). */
export type AdhaCalendarSeason = Readonly<{
  /** The last Riyadh day a customer may book on; later, every day is PAST_CUTOFF for a booking. */
  lastBookingDate: CalendarDate;
  /** In date order. */
  days: readonly AdhaCalendarDay[];
}>;
