import type { CalendarDate } from '@common/time/calendar-date.type';

/** What a season save is checked against beyond its body. */
export type AdhaSeasonCheckContext = Readonly<{
  /** Today in Riyadh. */
  today: CalendarDate;
  /** The days already saved: spared by `notPast`. */
  savedDates: ReadonlySet<CalendarDate>;
  /** The ids of the active cutting styles. */
  activeCutIds: ReadonlySet<string>;
  /** The fields the DTO already refused (dotted paths): a rule reading one, or a field inside it, is skipped. */
  invalidFields?: readonly string[];
}>;
