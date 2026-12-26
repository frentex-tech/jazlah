import type { FeedType } from './feed-type.type';

/** A feed type as a listing, request or application names it (feed.md §3.2, §3.8). */
export type FeedTypeRef = Pick<FeedType, 'id' | 'code' | 'name'>;
