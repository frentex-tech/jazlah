import type { FeedPostType } from './feed-post-type.type';

/** A listing or a buy request, by type and id. */
export type FeedPostRef = Readonly<{ type: FeedPostType; id: string }>;
