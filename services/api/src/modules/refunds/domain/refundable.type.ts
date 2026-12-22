import type { Money } from '@common/money/money';

/**
 * What can still be refunded of an order: `total`, what was paid (the captured online
 * payment and the wallet part) minus refunds not failed; `card`, the part of it that can
 * go back to `cardPaymentId`: the captured payment less the card refunds not failed on
 * it (zero, and the id null, without a captured payment or once it is all refunded).
 */
export type Refundable = Readonly<{
  total: Money;
  card: Money;
  cardPaymentId: string | null;
}>;
