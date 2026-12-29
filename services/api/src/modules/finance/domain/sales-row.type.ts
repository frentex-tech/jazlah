import type { Money } from '@common/money/money';

/** Sale and refund entries summed for one key: a day index from the range's start, or a store id. */
export type SalesRow = Readonly<{
  key: string;
  /** Sale entries with an order: orders delivered or collected. */
  orders: number;
  /** Sales without VAT minus refunds. */
  sales: Money;
  /** Jazlah's commission minus what refunds gave back. */
  commission: Money;
}>;
