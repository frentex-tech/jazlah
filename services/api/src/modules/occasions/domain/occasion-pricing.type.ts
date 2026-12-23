import type { Money } from '@common/money/money';
import type { OccasionBreakdownEntry } from './occasion-breakdown-entry.type';
import type { OccasionLinePrice } from './occasion-line-price.type';

/** A priced request (`priceOccasion`): `total` is the sum of every breakdown row but `vat`. */
export type OccasionPricing = Readonly<{
  /** In the input's line order. */
  lines: readonly OccasionLinePrice[];
  breakdown: readonly OccasionBreakdownEntry[];
  total: Money;
  /** The VAT inside `total` (15/115, half up); informational. */
  vat: Money;
}>;
