/**
 * How long an `initiated` payment of a part counts as under way (contract §5.1): a new
 * attempt of that part is PAYMENT_IN_PROGRESS and the part shows `pending` meanwhile.
 */
export const OCCASION_ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
