export const COOKABLE_DISHES = Symbol('COOKABLE_DISHES');

/**
 * Which dishes some active kitchen cooks (KIT-API-1): a cook option or cooked product of
 * any other dish is not offered. Bound by the kitchens module, which owns kitchens and
 * imports catalog.
 */
export interface CookableDishes {
  /** The ids among `dishIds` that at least one active kitchen cooks. */
  cookableAmong(dishIds: readonly string[]): Promise<ReadonlySet<string>>;
}
