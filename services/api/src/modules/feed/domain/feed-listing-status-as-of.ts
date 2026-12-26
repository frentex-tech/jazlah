import type { FeedListing } from './feed-listing.type';
import type { FeedListingStatus } from './feed-listing-status.type';

/**
 * D-7: an `active` or `paused` listing whose `expiresAt` has passed reads `expired`
 * everywhere, before the job writes it. Live means `expiresAt > now`.
 */
export function feedListingStatusAsOf(
  listing: Pick<FeedListing, 'status' | 'expiresAt'>,
  now: Date,
): FeedListingStatus {
  return (listing.status === 'active' || listing.status === 'paused') &&
    listing.expiresAt.getTime() <= now.getTime()
    ? 'expired'
    : listing.status;
}
