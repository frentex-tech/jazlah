import type { CalendarDate } from '@common/time/calendar-date.type';

/** A store's entries within Riyadh days, either end open. */
export type LedgerEntriesFilter = Readonly<{
  vendorId: string;
  from: CalendarDate | null;
  to: CalendarDate | null;
}>;
