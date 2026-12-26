/** The listing statuses the admin list filters on (contract §5.3); `deleted` is never listed. */
export const ADMIN_FEED_LISTING_STATUSES = [
  'active',
  'paused',
  'expired',
  'removed',
] as const;
