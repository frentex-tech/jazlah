import type { Money } from '@common/money/money';

/** Paid contributions in a period, and the sacrifices executed in it and open or full now. */
export type CharityReport = Readonly<{
  contributionsCount: number;
  sharesSold: number;
  amount: Money;
  contributorsCount: number;
  sacrificesExecuted: number;
  sacrificesFull: number;
  sacrificesOpen: number;
}>;
