/** When a product cooked for an order placed now can arrive (KIT-API-1, contract §5.5). */
export type CookReadiness = Readonly<{
  /** `cookReadyDate`, Riyadh `yyyy-MM-dd`. */
  date: string;
  /** Minutes from now to that day's delivery window start, never below 0. */
  readyInMinutes: number;
  /** `cutoffs.cooked.time`, null when none. */
  sameDayCutoff: string | null;
}>;
