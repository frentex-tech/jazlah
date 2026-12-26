import type { FeedListingStatus } from './feed-listing-status.type';

/**
 * `details.reason` of FEED_LISTING_NOT_FOUND (feed.md §4.1): why a listing is not live,
 * `seller_banned` for a feed-banned seller (#150), or null for an unknown id and for a
 * seller whose account is off (O-6).
 */
export function feedListingHiddenReason(
  statusNow: FeedListingStatus | null,
  seller: { active: boolean; banned: boolean } = {
    active: true,
    banned: false,
  },
): Exclude<FeedListingStatus, 'active'> | 'seller_banned' | null {
  if (seller.banned) return 'seller_banned';
  return statusNow === null || statusNow === 'active' || !seller.active
    ? null
    : statusNow;
}
