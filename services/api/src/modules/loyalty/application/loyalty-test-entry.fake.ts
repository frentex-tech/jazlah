import type { NewPointsTransaction } from '../domain/new-points-transaction.type';

/** An earn entry for `userId` (unit tests only). */
export function earnEntry(
  userId: string,
  points: number,
  expiresAt: Date,
  key = `earn:${userId}:${points}`,
): NewPointsTransaction {
  return {
    userId,
    type: 'earn',
    points,
    orderId: null,
    note: null,
    expiresAt,
    idempotencyKey: key,
  };
}
