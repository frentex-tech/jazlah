import type { Money } from '@common/money/money';
import type { OccasionLineNames } from './occasion-line-names.type';
import type { OccasionLineRefusal } from './occasion-line-refusal.type';

/** A line priced by the catalog now (`OccasionCatalog.priceLines`), its defaults filled in. */
export type OccasionLineQuote = Readonly<{
  /** The first reason the line can't be bought; null when it can. */
  refusal: OccasionLineRefusal | null;
  /** Size + cut extra + packaging extra (`PricingService`); zero when refused. */
  unit: Money;
  /** The cook option's extra per animal (KIT-API-1); zero without a dish or when refused. */
  cookExtra: Money;
  /** The cut priced: the chosen one, else the product's first; null when it has none. */
  cuttingStyleId: string | null;
  /** The packaging priced: the chosen one, else the product's first; null when it has none. */
  packaging: string | null;
  /** Null when refused. */
  names: OccasionLineNames | null;
}>;
