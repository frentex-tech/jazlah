import type { CalendarDate } from '@common/time/calendar-date.type';
import type { NamedReference } from '@modules/catalog';
import type { CheckoutDay } from '@modules/scheduling';
import type { AdhaSeasonRow } from './adha-season-row.type';

/** What one vendor's season days are built from (contract §3.2). */
export type AdhaVendorDaysInput = Readonly<{
  season: AdhaSeasonRow;
  now: Date;
  vendorId: string;
  /**
   * The season days as scheduling decides them for the vendor (its checkout's rules: each
   * slot's remaining, `cutoffs.adha`, `lastBookingDate`), by date.
   */
  scheduled: ReadonlyMap<CalendarDate, CheckoutDay>;
  /** The cuts the vendor's visible Adha products offer (or the one product's). */
  cuts: readonly NamedReference[];
}>;
