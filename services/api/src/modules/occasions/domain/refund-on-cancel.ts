import { Money } from '@common/money/money';
import type { OccasionOrderState } from './occasion-order-state.type';

/**
 * What a customer cancel would refund now (contract §5.1): every captured payment less
 * what was already refunded (failed refunds left out); 0 with no order. Before preparing
 * nothing was paid in cash and occasions take no wallet tender, so this is all of it.
 */
export function refundOnCancel(
  order: Pick<OccasionOrderState, 'payments' | 'refunds'> | null,
): Money {
  if (order === null) return Money.zero();
  const paid = Money.sum(
    order.payments
      .filter((p) => p.status === 'captured' || p.status === 'refunded')
      .map((p) => p.amount),
  );
  const back = Money.sum(
    order.refunds.filter((r) => r.status !== 'failed').map((r) => r.amount),
  );
  return back.isGreaterThan(paid) ? Money.zero() : paid.subtract(back);
}
