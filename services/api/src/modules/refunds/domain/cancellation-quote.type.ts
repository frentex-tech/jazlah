import type { Money } from '@common/money/money';

/** What cancelling an order now gives back (`QuoteOrderCancellationUseCase`). */
export type CancellationQuote = Readonly<{
  /** The items after the coupon and the points. */
  items: Money;
  deliveryFee: Money;
  fee: Money;
  refund: Money;
  /** Whether some of it can go back to the card that paid. */
  originalAllowed: boolean;
}>;
