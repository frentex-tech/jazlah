import type { Money } from '@common/money/money';

/** Points earned on `amount` at `pointsPerRiyal` per riyal, rounded down to a whole point. */
export function pointsForAmount(amount: Money, pointsPerRiyal: number): number {
  return amount.multiplyByFractionDown(pointsPerRiyal, 100).halalas;
}
