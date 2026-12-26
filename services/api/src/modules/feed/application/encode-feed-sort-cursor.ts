import type { FeedSortCursor } from './feed-sort-cursor.type';

/** The opaque `nextCursor`: base64url JSON of `[sortValue, id, filterHash]`. Clients never read or build it. */
export function encodeFeedSortCursor(cursor: FeedSortCursor): string {
  return Buffer.from(
    JSON.stringify([cursor.sortValue, cursor.id, cursor.filterHash]),
  ).toString('base64url');
}
