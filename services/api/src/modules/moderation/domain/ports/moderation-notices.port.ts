import type { FeedPost } from '../feed-post.type';

export const MODERATION_NOTICES = Symbol('MODERATION_NOTICES');

/**
 * The moderation push + inbox notifications (contract §9), written to the notifications
 * outbox inside the caller's transaction with the key `feed-moderation:<actionId>` (the
 * step's id), so a retry sends nothing twice. Cascades notify no one.
 */
export interface ModerationNotices {
  /** `feed_seller_approved` to the applicant, route `feed_seller`. */
  sellerApproved(
    notice: Readonly<{
      actionId: string;
      userId: string;
      applicationId: string;
    }>,
  ): Promise<void>;
  /** `feed_seller_rejected` to the applicant, route `feed_seller`. */
  sellerRejected(
    notice: Readonly<{
      actionId: string;
      userId: string;
      applicationId: string;
    }>,
  ): Promise<void>;
  /** `feed_listing_removed` to the owner with `{title}`, route `feed_listing` or `feed_buy_request`. */
  postRemoved(
    notice: Readonly<{ actionId: string; post: FeedPost }>,
  ): Promise<void>;
  /** `feed_listing_restored` to the owner with `{title}`, route as `postRemoved`. */
  postRestored(
    notice: Readonly<{ actionId: string; post: FeedPost }>,
  ): Promise<void>;
  /** `feed_warning` to the reported user, route `feed`. */
  warned(notice: Readonly<{ actionId: string; userId: string }>): Promise<void>;
  /** `feed_banned` to the user with `{reason}`, route `feed`. */
  banned(
    notice: Readonly<{ actionId: string; userId: string; reason: string }>,
  ): Promise<void>;
  /** `feed_unbanned` to the user, route `feed`. */
  unbanned(
    notice: Readonly<{ actionId: string; userId: string }>,
  ): Promise<void>;
}
