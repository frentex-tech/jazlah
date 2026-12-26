import type { FeedPostType } from './feed-post-type.type';

/** The post type a listing or buy-request report is about (contract §5.4 `context.type`). */
export const REPORT_TARGET_CONTEXTS: Readonly<
  Record<'listing' | 'buy_request', FeedPostType>
> = { listing: 'feed_listing', buy_request: 'feed_buy_request' };
