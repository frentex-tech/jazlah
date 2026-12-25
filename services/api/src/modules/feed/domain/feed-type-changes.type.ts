/** What an admin may change on a feed type (feed.md §4.7); the code never changes. */
export interface FeedTypeChanges {
  name?: { ar: string; en: string };
  sortOrder?: number;
  isHidden?: boolean;
}
