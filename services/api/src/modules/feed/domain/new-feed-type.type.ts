/** A feed type an admin adds (feed.md §4.7); it starts visible. */
export interface NewFeedType {
  code: string;
  name: { ar: string; en: string };
  sortOrder: number;
}
