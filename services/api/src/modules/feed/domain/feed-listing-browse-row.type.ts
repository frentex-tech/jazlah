import type { FeedListing } from './feed-listing.type';

/** One public listing found: the listing, its distance from `near` in metres (null without), and its sort value for the cursor. */
export type FeedListingBrowseRow = Readonly<{
  listing: FeedListing;
  distanceMeters: number | null;
  sortValue: string | number;
}>;
