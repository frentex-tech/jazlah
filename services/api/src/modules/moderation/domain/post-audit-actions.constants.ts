import { MODERATION_AUDIT } from './moderation-audit-actions.constants';
import type { FeedPostType } from './feed-post-type.type';

/** The audit actions of removing and restoring each post type (contract §7). */
export const POST_AUDIT: Readonly<
  Record<
    FeedPostType,
    Readonly<{
      removed: (typeof MODERATION_AUDIT)[keyof typeof MODERATION_AUDIT];
      restored: (typeof MODERATION_AUDIT)[keyof typeof MODERATION_AUDIT];
    }>
  >
> = {
  feed_listing: {
    removed: MODERATION_AUDIT.listingRemoved,
    restored: MODERATION_AUDIT.listingRestored,
  },
  feed_buy_request: {
    removed: MODERATION_AUDIT.buyRequestRemoved,
    restored: MODERATION_AUDIT.buyRequestRestored,
  },
};
