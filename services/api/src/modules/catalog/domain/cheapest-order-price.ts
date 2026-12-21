import { Money } from '@common/money/money';

/**
 * What the cheapest order of one unit costs: the lowest size price plus the cheapest
 * cutting style's extra, since a product offering cutting styles requires one
 * (OPTION_REQUIRED); packaging is optional, so none is added. Null without a size.
 */
export function cheapestOrderPrice(
  minPrice: Money | null,
  cuttingExtras: readonly Money[],
): Money | null {
  if (minPrice === null) return null;
  return minPrice.add(Money.min(cuttingExtras) ?? Money.zero());
}
