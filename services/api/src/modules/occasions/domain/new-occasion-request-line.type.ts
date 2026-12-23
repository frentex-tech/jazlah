import type { Money } from '@common/money/money';
import type { OccasionLineNames } from './occasion-line-names.type';

/** A priced line before it is stored. */
export type NewOccasionRequestLine = Readonly<{
  productId: string;
  sizeId: string;
  quantity: number;
  /** Null when the product has no cutting options. */
  cuttingStyleId: string | null;
  /** Null when the product has no packaging options. */
  packaging: string | null;
  exclusionItemIds: readonly string[];
  cookDishId: string | null;
  /** The unit price at `POST`: size + cut extra + packaging extra (`PricingService.priceLine`). Never changes. */
  estimateUnit: Money;
  /** The unit price now: `estimateUnit`, or the admin quote's `carcassUnitHalalas`. */
  unit: Money;
  /** The cook dish's extra for one animal; zero without a dish. */
  cookExtraPerUnit: Money;
  names: OccasionLineNames;
}>;
