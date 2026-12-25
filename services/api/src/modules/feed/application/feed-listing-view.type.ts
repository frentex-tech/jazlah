import type { FeedListingStatus } from '../domain/feed-listing-status.type';
import type { FeedListing } from '../domain/feed-listing.type';

/** A listing as every audience reads it (feed.md §3.2): status as of now, the gallery's URLs, the price per kg and the distance. */
export type FeedListingView = Readonly<{
  listing: FeedListing;
  status: FeedListingStatus;
  images: readonly Readonly<{ mediaId: string; url: string }>[];
  pricePerKgHalalas: number | null;
  /** From `near`, rounded to 0.1 km; null without it. */
  distanceKm: number | null;
}>;
