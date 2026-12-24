import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OrderOptionSnapshot } from './order-option-snapshot.type';

/** The names of a line as they were when ordered. */
export type OrderItemNames = Readonly<{
  name: LocalizedText;
  size: Readonly<{
    id: string;
    approxWeightGrams: number;
    tag: LocalizedText | null;
  }>;
  cutting: OrderOptionSnapshot | null;
  exclusions: readonly OrderOptionSnapshot[];
  /** The cook option's dish as ordered (KIT-API-1); null when not cooked, and for lines ordered before. */
  cook: OrderOptionSnapshot | null;
  /** A `cooked` product's own dish as ordered (D-7); null for other products, and for lines ordered before #127. */
  dish: OrderOptionSnapshot | null;
}>;
