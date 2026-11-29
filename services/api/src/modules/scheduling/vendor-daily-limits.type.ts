/** A vendor's own daily limits; null: the operations settings' default. */
export type VendorDailyLimits = Readonly<{
  ordersPerDay: number | null;
  carcassesPerDay: number | null;
}>;
