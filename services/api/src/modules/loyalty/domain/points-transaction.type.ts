import type { PointsTransactionType } from './points-transaction-type.type';

/** One entry of the points ledger, as saved. */
export type PointsTransaction = Readonly<{
  id: string;
  userId: string;
  type: PointsTransactionType;
  /** Positive added, negative taken. */
  points: number;
  balanceAfterPoints: number;
  /** The order it is about; null otherwise. */
  orderId: string | null;
  /** The admin's reason; null otherwise. */
  note: string | null;
  /** When points added expire; null for points taken. */
  expiresAt: Date | null;
  createdAt: Date;
}>;
