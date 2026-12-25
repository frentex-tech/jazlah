import type { FeedListingStatus } from './feed-listing-status.type';

/**
 * `details.reason` of FEED_LISTING_NOT_FOUND (feed.md §4.1): why a listing is not live,
 * or null for an unknown id and for a seller whose account is off (O-6).
 */
export function feedListingHiddenReason(
  statusNow: FeedListingStatus | null,
  sellerActive = true,
): Exclude<FeedListingStatus, 'active'> | null {
  return statusNow === null || statusNow === 'active' || !sellerActive
    ? null
    : statusNow;
}
