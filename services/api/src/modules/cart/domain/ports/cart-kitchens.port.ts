export const CART_KITCHENS = Symbol('CART_KITCHENS');

/**
 * Whether a kitchen can cook a cooking cart on a day (contract kitchens.md §5.5, QA K-3):
 * bound by the cooking module (which the cart cannot import); unbound, every day passes.
 * It reserves nothing.
 */
export interface CartKitchens {
  /** Of `dates`, those on which at least one kitchen fits the dishes for the delivery point. */
  daysWithKitchen(
    request: Readonly<{
      dishes: readonly Readonly<{ dishId: string; quantity: number }>[];
      point: Readonly<{ latitude: number; longitude: number }> | null;
      dates: readonly string[];
    }>,
  ): Promise<ReadonlySet<string>>;
}
