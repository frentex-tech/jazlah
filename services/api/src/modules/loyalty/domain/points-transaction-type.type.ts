import type { POINTS_TRANSACTION_TYPES } from './points-transaction-types.constants';

/** Why the points balance moved. */
export type PointsTransactionType = (typeof POINTS_TRANSACTION_TYPES)[number];
