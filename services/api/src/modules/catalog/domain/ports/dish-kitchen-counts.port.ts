/** Injection token of the DishKitchenCounts port. */
export const DISH_KITCHEN_COUNTS = Symbol('DISH_KITCHEN_COUNTS');

/**
 * How many kitchens cook each dish (KIT-API-1, the admin dish's `kitchensCount`). Bound
 * by the kitchens module, which owns kitchens and imports catalog; while it is not bound
 * every count is 0.
 */
export interface DishKitchenCounts {
  /** The number of kitchens (active or paused) that cook each dish; a dish none cooks may be left out. */
  countsOf(dishIds: readonly string[]): Promise<ReadonlyMap<string, number>>;
}
