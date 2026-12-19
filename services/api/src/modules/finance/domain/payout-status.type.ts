import type { PAYOUT_STATUSES } from './payout-statuses.constants';

/** Where a payout stands (PAYOUT_STATUSES). */
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];
