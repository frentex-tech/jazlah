/** One figure today and yesterday (Riyadh days), and how it moved. */
export type DayComparison<T> = Readonly<{
  today: T;
  yesterday: T;
  /** Percent change from yesterday (percentChange); for a percentage, the difference in points. Null when it cannot be told. */
  change: number | null;
}>;
