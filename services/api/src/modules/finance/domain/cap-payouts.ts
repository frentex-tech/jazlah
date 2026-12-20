import { Money } from '@common/money/money';
import type { Payout } from './payout.type';
import type { PayoutCap } from './payout-cap.type';

/**
 * The unpaid payouts a balance no longer covers (QA M-6): the balance goes to them oldest
 * first, and each gets what is left of it, never more than its amount nor below zero.
 * Only the payouts that must go down are returned; a balance that grew raises none.
 */
export function capPayouts(
  unpaid: readonly Payout[],
  balance: Money,
): PayoutCap[] {
  let left = balance.isGreaterThan(Money.zero()) ? balance : Money.zero();
  const caps: PayoutCap[] = [];
  for (const payout of unpaid) {
    const amount = Money.min([payout.amount, left]) ?? Money.zero();
    left = left.subtract(amount);
    if (amount.isLessThan(payout.amount)) caps.push({ payout, amount });
  }
  return caps;
}
