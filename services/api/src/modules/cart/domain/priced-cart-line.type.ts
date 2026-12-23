import type { Money } from '@common/money/money';
import type { CartLine } from './cart-line.type';
import type { CartOrderType } from './cart-order-type.type';
import type { LineDisplay } from './line-display.type';
import type { LineFulfilment } from './line-fulfilment.type';

/** A saved line as the cart shows it now. */
export type PricedCartLine = Readonly<{
  id: string;
  line: CartLine;
  /**
   * Today's display when the public can see it, else the one kept with the line; the
   * cook dish stays as chosen while the product no longer offers it (the line is then
   * unavailable).
   */
  display: LineDisplay;
  /** The kind of order the line makes (`lineOrderType`, KIT-API-1). */
  orderType: CartOrderType;
  imageUrl: string | null;
  isAvailable: boolean;
  /** How the product may be fulfilled now; null when the public cannot see it. */
  fulfilment: LineFulfilment | null;
  /** The accepted unit price × quantity. */
  total: Money;
}>;
