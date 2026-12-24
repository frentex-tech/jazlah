import type { Money } from '@common/money/money';
import type { CheckoutCartLine } from './checkout-cart-line.type';

/** The customer's cart as checkout reads it. */
export type CheckoutCart = Readonly<{
  /** Null for an empty cart. */
  vendorId: string | null;
  /** How each line's product may be fulfilled; null for one the public cannot see. */
  lineFulfilments: readonly ('delivery' | 'pickup' | 'both' | null)[];
  /** The kinds of order the cart holds. */
  orderTypes: readonly (
    'ready_meat' | 'carcass' | 'cooked' | 'occasion' | 'adha'
  )[];
  /** Each line's kind of order, cut, cook dish and quantity: what an Eid al-Adha day checks (#131). */
  lines: readonly CheckoutCartLine[];
  /** subtotal − discount + delivery fee, VAT included. */
  total: Money;
}>;
