import { BASIS_POINTS_WHOLE } from '@common/money/basis-points.constants';
import type { Money } from '@common/money/money';
import type { OccasionDepositSplit } from './occasion-deposit-split.type';

const BASIS_POINTS_PER_PERCENT = 100;

/**
 * The deposit (`depositPct` of the quote, half up) and the balance (the rest), so the two
 * always sum to the quote (contract §4.3). `depositPct` is 1 to 100; 100 leaves no balance.
 */
export function splitOccasionDeposit(
  quote: Money,
  depositPct: number,
): OccasionDepositSplit {
  const depositShare = depositPct * BASIS_POINTS_PER_PERCENT;
  const [deposit, balance] = quote.splitByBasisPoints([
    depositShare,
    BASIS_POINTS_WHOLE - depositShare,
  ]);
  if (deposit === undefined || balance === undefined) {
    throw new RangeError('A split in two gives two parts');
  }
  return { deposit, balance };
}
