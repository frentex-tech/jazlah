import type { PointsTransactionType } from './points-transaction-type.type';

/** An entry to append to the ledger; `idempotencyKey` makes it happen once. */
export type NewPointsTransaction = Readonly<{
  userId: string;
  type: PointsTransactionType;
  points: number;
  orderId: string | null;
  note: string | null;
  expiresAt: Date | null;
  idempotencyKey: string;
}>;
