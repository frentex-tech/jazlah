/** A store's ratings as its header shows them (RAT-API-1). */
export type VendorRating = Readonly<{
  /** The average store stars, one decimal; null before the first rating. */
  avg: number | null;
  count: number;
}>;
