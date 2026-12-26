/** feed.md §2.2: a listing's statuses. `expired` is also read on the fly once `expiresAt` passes (D-7). */
export const FEED_LISTING_STATUSES = [
  'active',
  'paused',
  'expired',
  'removed',
  'deleted',
] as const;
