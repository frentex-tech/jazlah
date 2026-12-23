import type { ProductDetails } from './product-details.type';

/**
 * A live product as the public may buy it with cooking (KIT-API-1, kitchens contract §1,
 * §5.5). `cookable` holds the dish ids that are active and that some active kitchen
 * cooks; it is ignored while the `kitchens` flag is off.
 *
 * - Flag off: a `cooked` product is hidden (null, as an unpublished one) and every other
 *   product offers no cook option.
 * - Flag on: only the cook options of cookable dishes are offered, and a `cooked`
 *   product whose dish is not cookable is unavailable (shown, not buyable).
 * - A pickup-only product offers no cook option: cooking is delivered only (D-2).
 */
export function offeredCooking(
  product: ProductDetails,
  kitchensOn: boolean,
  cookable: ReadonlySet<string>,
): ProductDetails | null {
  if (!kitchensOn) {
    return product.orderType === 'cooked'
      ? null
      : { ...product, cookOptions: [] };
  }
  return {
    ...product,
    isAvailable:
      product.isAvailable &&
      (product.dishId === null || cookable.has(product.dishId)),
    cookOptions:
      product.fulfilment === 'pickup'
        ? []
        : product.cookOptions.filter((option) => cookable.has(option.dishId)),
  };
}
