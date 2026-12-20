import { Money } from '@common/money/money';
import type { OrderRefundShare } from './order-refund-share.type';

/**
 * The points of `earned` an order's refunds take back: a refund comes off the items
 * first (DECISIONS.md, "Refunds come off the items first"), so the share of the items
 * refunded so far, rounded down, and all of them once the items are refunded in full.
 */
export function refundedPoints(
  earned: number,
  share: OrderRefundShare,
): number {
  const { baseHalalas, refundedHalalas } = share;
  if (refundedHalalas >= baseHalalas) return earned;
  return Money.of(refundedHalalas).multiplyByFractionDown(earned, baseHalalas)
    .halalas;
}
