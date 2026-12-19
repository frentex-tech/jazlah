import type { Money } from '@common/money/money';

/** Cash collected by couriers in a range, and the part the delivery company has settled. */
export type CodTotals = Readonly<{
  shipments: number;
  collected: Money;
  settled: Money;
}>;
