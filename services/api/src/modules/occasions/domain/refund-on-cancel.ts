import { Money } from '@common/money/money';
import { isPaidOccasionPayment } from './is-paid-occasion-payment';
import type { OccasionOrderState } from './occasion-order-state.type';

/**
 * What a customer cancel would refund now (contract §5.1): every captured payment less
 * what was already refunded (failed refunds left out); a payment captured late and its
 * refund count as neither; 0 with no order. Before preparing
 * nothing was paid in cash and occasions take no wallet tender, so this is all of it.
 */
export function refundOnCancel(
  order: Pick<OccasionOrderState, 'payments' | 'refunds'> | null,
): Money {
  if (order === null) return Money.zero();
  const paid = Money.sum(
    order.payments.filter(isPaidOccasionPayment).map((p) => p.amount),
  );
  // A late capture's own refund gives back that payment, not what was paid (§6.1).
  const late = new Set(order.payments.filter((p) => p.late).map((p) => p.id));
  const back = Money.sum(
    order.refunds
      .filter(
        (r) =>
          r.status !== 'failed' &&
          (r.paymentId === null || !late.has(r.paymentId)),
      )
      .map((r) => r.amount),
  );
  return back.isGreaterThan(paid) ? Money.zero() : paid.subtract(back);
}
