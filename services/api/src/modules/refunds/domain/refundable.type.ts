import type { Money } from '@common/money/money';

/**
 * What can still be refunded of an order: `total`, what was paid (the captured online
 * payment and the wallet part) minus refunds not failed; `card`, the part of it that can
 * go back to `cardPaymentId` (zero, and the id null, without a captured payment or once
 * a card refund was made on it: the provider checks a repeat by the amount refunded).
 */
export type Refundable = Readonly<{
  total: Money;
  card: Money;
  cardPaymentId: string | null;
}>;
