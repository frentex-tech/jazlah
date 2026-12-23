/**
 * When cooked food ordered now can arrive (KIT-API-1, contract §5.5), from the
 * operations settings and JAZLA's delivery days.
 */
export type CookingDay = Readonly<{
  /**
   * The earliest Riyadh day (`yyyy-MM-dd`) a cooked order placed now can be delivered
   * under `cutoffs.cooked` and JAZLA's capacity; null when no day of the horizon is open.
   */
  earliestDate: string | null;
  /** That day's delivery window start (`HH:mm`, Riyadh); null when `earliestDate` is. */
  windowStart: string | null;
  /** `cutoffs.cooked.time` (`HH:mm`), null when cooked orders have no same-day cut-off. */
  sameDayCutoff: string | null;
}>;
