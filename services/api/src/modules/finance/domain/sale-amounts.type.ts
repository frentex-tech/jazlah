import type { Money } from '@common/money/money';

/** What a sale or refund moves in a store's ledger, signed as the entry records it. */
export type SaleAmounts = Readonly<{
  /** Sales net of VAT: positive for a sale, negative for a refund. */
  sales: Money;
  /** Jazlah's commission: negative for a sale (taken), positive for a refund (given back). */
  commission: Money;
}>;
