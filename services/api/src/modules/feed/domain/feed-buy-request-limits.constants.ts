/** feed.md §4.5 and §7: the fixed buy-request rules. */
export const FEED_BUY_REQUEST_LIMITS = {
  /** `open` requests a customer may have at once (FEED_BUY_REQUEST_LIMIT). */
  maxOpen: 10,
  /** `neededBy` is from today to today plus this many days (Riyadh). */
  neededByMaxDays: 60,
  /** Requests the expiry job moves per run. */
  expiryBatch: 200,
} as const;
