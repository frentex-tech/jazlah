import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A product's units and line totals over a range, in orders that count as sales; its name as last ordered. */
export type ProductSales = Readonly<{
  productId: string;
  name: LocalizedText;
  quantity: number;
  salesHalalas: number;
}>;
