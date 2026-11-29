/** One day's own limits for a vendor; null: the vendor's daily limit. */
export type DayLimits = Readonly<{
  ordersLimit: number | null;
  carcassesLimit: number | null;
}>;
