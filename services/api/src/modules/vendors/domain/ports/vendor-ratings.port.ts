import type { VendorRating } from '../vendor-rating.type';

/** Injection token of the VendorRatings port. */
export const VENDOR_RATINGS = Symbol('VENDOR_RATINGS');

/** The rating counters kept on each vendor (RAT-API-1). */
export interface VendorRatings {
  /** Each vendor's ratings by id, or null while the `ratings` flag is off (show none). */
  shownOf(
    vendorIds: readonly string[],
  ): Promise<ReadonlyMap<string, VendorRating> | null>;

  /** Adds one rating of `stars` to the vendor, in one atomic increment (joins the open transaction). */
  add(vendorId: string, stars: number): Promise<void>;
}
