/** How the vendor itself works, set from its own dashboard, apart from the limits an admin sets. */
export type VendorWeek = Readonly<{
  /** The weekdays it does not work, 0 Sunday to 6 Saturday. */
  closedWeekdays: readonly number[];
  /** The orders a day it takes; null: up to the admin's limit. */
  ordersPerDay: number | null;
}>;
