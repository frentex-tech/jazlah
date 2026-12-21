import type { Money } from '@common/money/money';

/** What an order was actually paid with, and the wallet part given back after it was paid. */
export type OrderPaidParts = Readonly<{
  /** Taken from the wallet: all of it once the order was paid, else what it still holds. */
  walletPaid: Money;
  /** Captured on the card, or cash collected on a delivered or collected COD order. */
  cardOrCashPaid: Money;
  /** The wallet part given back after the order was paid (a reject or a return): a refund. */
  walletGivenBack: Money;
}>;
