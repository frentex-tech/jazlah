import type { PointsTransaction as PointsTransactionRow } from '@infra/database/generated/prisma/client';
import type { PointsTransaction } from '../domain/points-transaction.type';

export function toPointsTransaction(
  row: PointsTransactionRow,
): PointsTransaction {
  return {
    id: row.id,
    userId: row.userId,
    type: row.type,
    points: row.points,
    balanceAfterPoints: row.balanceAfterPoints,
    orderId: row.orderId,
    note: row.note,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
  };
}
