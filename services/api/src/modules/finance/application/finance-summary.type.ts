import type { Money } from '@common/money/money';

/** The admin finance cards: the range's totals against the days before, and what is owed now. */
export type FinanceSummary = Readonly<{
  sales: Money;
  commission: Money;
  previousSales: Money;
  previousCommission: Money;
  /** The positive balances of active stores. */
  vendorDues: Money;
  /** The positive balances of suspended stores. */
  onHold: Money;
}>;
