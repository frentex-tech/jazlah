import type { Money } from '@common/money/money';
import type { OccasionDueAmounts } from './occasion-due-amounts.type';
import { splitOccasionDeposit } from './split-occasion-deposit';

/**
 * The quote's deposit and balance (`splitOccasionDeposit`) and what the customer still
 * pays of each (animals.md §4.4, A2): `prepaid` (the linked animal's deposit + visit-fee
 * credit, `occasionPrepaid`) comes off the deposit first, then the balance, never below 0.
 * With nothing prepaid the due amounts are the split's.
 */
export function occasionDueAmounts(
  quote: Money,
  depositPct: number,
  prepaid: Money,
): OccasionDueAmounts {
  const { deposit, balance } = splitOccasionDeposit(quote, depositPct);
  const offDeposit = smaller(prepaid, deposit);
  const offBalance = smaller(prepaid.subtract(offDeposit), balance);
  return {
    deposit,
    balance,
    prepaid,
    depositDue: deposit.subtract(offDeposit),
    balanceDue: balance.subtract(offBalance),
  };
}

function smaller(a: Money, b: Money): Money {
  return a.isLessThan(b) ? a : b;
}
