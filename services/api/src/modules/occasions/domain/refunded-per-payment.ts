import { Money } from '@common/money/money';
import type { OccasionOrderState } from './occasion-order-state.type';

/**
 * How much of each captured payment was refunded (failed refunds left out): a card
 * refund counts on its payment; a wallet refund is spread over the captured payments
 * newest first, each up to what it has left, as a card refund is split (contract §6.4).
 */
export function refundedPerPayment(
  order: Pick<OccasionOrderState, 'payments' | 'refunds'>,
): ReadonlyMap<string, Money> {
  const captured = order.payments.filter(
    (payment) => payment.status === 'captured' || payment.status === 'refunded',
  );
  const refunded = new Map<string, Money>(
    captured.map((payment) => [payment.id, Money.zero()]),
  );
  let toWallet = Money.zero();
  for (const refund of order.refunds) {
    if (refund.status === 'failed') continue;
    const current =
      refund.paymentId === null ? undefined : refunded.get(refund.paymentId);
    if (current === undefined) toWallet = toWallet.add(refund.amount);
    else if (refund.paymentId !== null)
      refunded.set(refund.paymentId, current.add(refund.amount));
  }
  for (const payment of captured) {
    if (toWallet.halalas === 0) break;
    const done = refunded.get(payment.id) ?? Money.zero();
    const left = payment.amount.subtract(done);
    const take = left.isLessThan(toWallet) ? left : toWallet;
    refunded.set(payment.id, done.add(take));
    toWallet = toWallet.subtract(take);
  }
  return refunded;
}
