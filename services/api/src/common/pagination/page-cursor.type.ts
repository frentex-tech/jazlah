/**
 * Where a page of a list ends: the sort key of its last item. Lists are ordered newest
 * first by creation time, then id, so the next page starts strictly after it. A list
 * ordered first by a group (the occasions admin queue: `needs_quote` first) also carries
 * the last item's `rank`, smaller first; other lists leave it out.
 */
export type PageCursor = Readonly<{
  createdAt: Date;
  id: string;
  rank?: number;
}>;
