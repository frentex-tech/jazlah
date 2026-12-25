/**
 * Where a page of a feed list ends, for sorts other than `createdAt` (feed.md §4.1): the
 * last item's sort value (an ISO time for `newest`, a price, or metres for `nearest`),
 * its id, and the hash of the query that made the page, so a cursor read with other
 * filters or another sort is refused.
 */
export type FeedSortCursor = Readonly<{
  sortValue: string | number;
  id: string;
  filterHash: string;
}>;
