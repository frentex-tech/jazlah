export const CHECKOUT_KITCHENS = Symbol('CHECKOUT_KITCHENS');

/**
 * Whether a kitchen can cook a cooking cart on a day (contract kitchens.md §5.5, from
 * #127): bound by the cooking module (which checkout cannot import); unbound, every day
 * passes. It reserves nothing.
 */
export interface CheckoutKitchens {
  /** Of `dates`, those on which at least one kitchen fits the dishes for the delivery point (null: none chosen yet). */
  daysWithKitchen(
    request: Readonly<{
      dishes: readonly Readonly<{ dishId: string; quantity: number }>[];
      point: Readonly<{ latitude: number; longitude: number }> | null;
      dates: readonly string[];
    }>,
  ): Promise<ReadonlySet<string>>;
}
