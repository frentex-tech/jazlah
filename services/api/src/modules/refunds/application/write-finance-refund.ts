import type { OutboxWriter } from '@infra/database/outbox-writer';
import type { RefundRecord } from '../domain/refund-record.type';

/**
 * Tells finance a refund succeeded (outbox topic `finance.order-refunds`, read by the
 * finance module), once per refund; call in the transaction that made it succeed.
 */
export function writeFinanceRefund(
  outbox: Pick<OutboxWriter, 'write'>,
  refund: RefundRecord,
): Promise<void> {
  return outbox.write(`finance-refund:${refund.id}`, 'finance.order-refunds', {
    refundId: refund.id,
    orderId: refund.orderId,
    amountHalalas: String(refund.amount.halalas),
    reason: refund.reason,
  });
}
