import type { FeedListingView } from './feed-listing-view.type';

/** A page of the public listings (feed.md §4.1). */
export type FeedListingBrowsePage = Readonly<{
  items: FeedListingView[];
  nextCursor: string | null;
  totalCount: number;
}>;
