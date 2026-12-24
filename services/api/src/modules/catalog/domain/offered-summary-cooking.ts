import type { ProductSummary } from './product-summary.type';

/**
 * A public list's card as the public may buy it with cooking (KIT-API-1), as
 * `offeredCooking` decides for the product page. `cookable` holds the dish ids that are
 * active and that some active kitchen cooks; the list leaves `cooked` products out while
 * the `kitchens` flag is off, so here the flag only drops the cook options.
 */
export function offeredSummaryCooking(
  summary: ProductSummary,
  kitchensOn: boolean,
  cookable: ReadonlySet<string>,
): ProductSummary {
  if (!kitchensOn) {
    return { ...summary, cookOptionDishIds: [] };
  }
  return {
    ...summary,
    isAvailable:
      summary.isAvailable &&
      (summary.dishId === null || cookable.has(summary.dishId)),
    cookOptionDishIds: summary.cookOptionDishIds.filter((id) =>
      cookable.has(id),
    ),
  };
}
