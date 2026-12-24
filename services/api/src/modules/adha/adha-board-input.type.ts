import type { NamedReference } from '@modules/catalog';
import type { AdhaSlotLineSum } from '@modules/orders';
import type { AdhaVendorSlotBooked } from '@modules/scheduling';
import type { AdhaSeasonRow } from './adha-season-row.type';

/** What the season's board is built from (contract §5.1). */
export type AdhaBoardInput = Readonly<{
  season: AdhaSeasonRow;
  now: Date;
  /** The one vendor the board is narrowed to; null for all. */
  vendorId: string | null;
  /** Active vendors with at least one published Adha product. */
  participatingVendorIds: readonly string[];
  /** The carcasses held by slot and vendor: scheduling's slot bookings, the customer's remaining's source. */
  booked: readonly AdhaVendorSlotBooked[];
  /** For `byMeatType`: the carcasses ordered by slot, vendor and product (orders not cancelled, expired unpaid left out). */
  sums: readonly AdhaSlotLineSum[];
  /** Each booked product's meat type; null for none (a product missing from the map counts as none). */
  meatTypes: ReadonlyMap<string, NamedReference | null>;
  /** Each vendor's name in the asked language. */
  vendorNames: ReadonlyMap<string, string>;
}>;
