/** A feed type (feed.md §3.1). */
export interface FeedType {
  id: string;
  /** `[a-z0-9-]`, never changes. */
  code: string;
  name: { ar: string; en: string };
  sortOrder: number;
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
}
