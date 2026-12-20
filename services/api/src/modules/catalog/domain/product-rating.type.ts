/** A product's ratings as a card shows them (RAT-API-1). */
export type ProductRating = Readonly<{
  /** The average order stars, one decimal; null before the first rating. */
  avg: number | null;
  count: number;
}>;
