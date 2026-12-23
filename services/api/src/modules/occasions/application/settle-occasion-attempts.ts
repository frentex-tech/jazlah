import type { OccasionOrderPayment } from '../domain/occasion-order-payment.type';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import type { OccasionPayments } from '../domain/ports/occasion-payments.port';

/**
 * Before a new payment of `parts` (or the balance in cash), asks the provider for each
 * `initiated` attempt of them and applies what it says (`OccasionPayments.settle`), as an
 * ordinary order's retry reconciles first. Outside any transaction. Answers the attempts
 * the provider answered for: only those may be cancelled for a new one.
 */
export async function settleOccasionAttempts(
  sources: Readonly<{
    orders: Pick<OccasionOrders, 'stateOf'>;
    payments: Pick<OccasionPayments, 'settle'>;
  }>,
  orderId: string | null,
  parts: readonly OccasionOrderPayment['part'][],
): Promise<ReadonlySet<string>> {
  const checked = new Set<string>();
  if (orderId === null) return checked;
  const { payments, status } = await sources.orders.stateOf(orderId);
  if (status === 'cancelled') return checked;
  for (const payment of payments) {
    if (
      payment.status === 'initiated' &&
      parts.includes(payment.part) &&
      (await sources.payments.settle(payment.id))
    )
      checked.add(payment.id);
  }
  return checked;
}
