import { Money } from '@common/money/money';
import type { OrderRefund as OrderRefundRow } from '@infra/database/generated/prisma/client';
import type { RefundRecord } from '../domain/refund-record.type';

export function toRefundRecord(row: OrderRefundRow): RefundRecord {
  return {
    id: row.id,
    orderId: row.orderId,
    userId: row.userId,
    amount: Money.of(Number(row.amountHalalas)),
    destination: row.destination,
    status: row.status,
    paymentId: row.paymentId,
    reason: row.reason,
    actorId: row.actorId,
    createdAt: row.createdAt,
  };
}
