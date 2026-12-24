/**
 * How long a payment attempt stays the one being paid (contract §6.1): under it a new
 * attempt is PAYMENT_IN_PROGRESS (or reuses it); from it the attempt, once its provider
 * was asked, may be cancelled for a new one. Ordinary orders' retry and occasions share it.
 */
export const PAYMENT_ATTEMPT_WINDOW_MS = 10 * 60 * 1_000;
