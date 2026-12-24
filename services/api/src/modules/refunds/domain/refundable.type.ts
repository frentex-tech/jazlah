import type { Money } from '@common/money/money';
import type { RefundCardPart } from './refund-card-part.type';

/**
 * What can still be refunded of an order: `total`, what was paid (the captured online
 * payments, the wallet part and the cash collected) minus refunds not failed; `card`, the
 * part of it that can go back to the cards that paid: each captured payment less the card
 * refunds not failed on it, summed (zero without a captured payment or once it is all
 * refunded); `cardPaymentId`, the newest payment with something left (null when `card` is
 * zero). `cardParts`, what each payment has left, newest first, is set only when more
 * than one payment has something left (an occasion's deposit and balance, contract §6.4);
 * with one, it is that payment and `card` (`cardPartsOf`).
 */
export type Refundable = Readonly<{
  total: Money;
  card: Money;
  cardPaymentId: string | null;
  cardParts?: readonly RefundCardPart[];
}>;
