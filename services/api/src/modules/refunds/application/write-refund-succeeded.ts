import type { OutboxWriter } from '@infra/database/outbox-writer';
import type { RefundRecord } from '../domain/refund-record.type';

/**
 * Tells finance (outbox topic `finance.order-refunds`) and loyalty (`loyalty.order-points`,
 * which takes back the points the refund reaches) that a refund succeeded, once per
 * refund; call in the transaction that made it succeed.
 */
export async function writeRefundSucceeded(
  outbox: Pick<OutboxWriter, 'write'>,
  refund: RefundRecord,
): Promise<void> {
  await outbox.write(`finance-refund:${refund.id}`, 'finance.order-refunds', {
    refundId: refund.id,
    orderId: refund.orderId,
    amountHalalas: String(refund.amount.halalas),
    reason: refund.reason,
  });
  await outbox.write(`loyalty-refund:${refund.id}`, 'loyalty.order-points', {
    userId: refund.userId,
    orderId: refund.orderId,
    status: 'refunded',
    refundId: refund.id,
  });
}
