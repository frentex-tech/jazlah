import type { Money } from '@common/money/money';

/** Sales and commission over sale and refund entries, signed as Jazlah reports them. */
export type LedgerTotals = Readonly<{
  /** Sales net of VAT minus refunds. */
  sales: Money;
  /** Jazlah's commission minus what refunds gave back (positive is earned). */
  commission: Money;
  /** Sale entries with an order counted: the orders delivered or collected. */
  orders: number;
}>;
