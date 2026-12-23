import type { OccasionLineChoice } from '../occasion-line-choice.type';
import type { OccasionLineQuote } from '../occasion-line-quote.type';

export const OCCASION_CATALOG = Symbol('OCCASION_CATALOG');

/** The catalog's prices of request lines (`PricingService`), as the public sees the products now. */
export interface OccasionCatalog {
  /** Each line priced, in the order given, a missing cut or packaging taken as the product's first option. */
  priceLines(
    lines: readonly OccasionLineChoice[],
  ): Promise<OccasionLineQuote[]>;
}
