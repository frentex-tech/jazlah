import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { NamedOption } from './named-option.type';
import type { ProductOrderType } from './product-order-type.type';

/**
 * What a line shows: its store, product name, size and chosen options with their names.
 * Kept with the line as last priced, so a line whose product the public can no longer
 * see still shows what it was.
 */
export type LineDisplay = Readonly<{
  /** Null only if the store could not be found. */
  vendorName: LocalizedText | null;
  name: LocalizedText;
  size: Readonly<{
    id: string;
    approxWeightGrams: number;
    tag: LocalizedText | null;
  }>;
  cutting: NamedOption | null;
  exclusions: readonly NamedOption[];
  /** The chosen cook option's dish; null when not cooked (KIT-API-1). */
  cook: NamedOption | null;
  /** A `cooked` product's own dish when last priced (D-7); null for other products. */
  dish: NamedOption | null;
  /** The product's order type when last priced (KIT-API-1); the line's own type is `lineOrderType`. */
  productOrderType: ProductOrderType;
}>;
