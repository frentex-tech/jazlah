import type { POINTS_ADJUSTMENT_TYPES } from '../domain/points-adjustment-types.constants';

/** An admin's credit or debit of a customer's points. */
export type AdjustPointsCommand = Readonly<{
  actorId: string;
  userId: string;
  idempotencyKey: string;
  type: (typeof POINTS_ADJUSTMENT_TYPES)[number];
  points: number;
  reason: string;
}>;
