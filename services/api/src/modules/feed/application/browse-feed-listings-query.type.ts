import type { FeedListingBrowseQuery } from '../domain/feed-listing-browse-query.type';

/** The public listings asked for, with the client's opaque cursor (feed.md §4.1). */
export type BrowseFeedListingsQuery = Omit<
  FeedListingBrowseQuery,
  'after' | 'hiddenUserIds'
> & {
  cursor?: string;
};
