import { Inject, Injectable } from '@nestjs/common';
import { OutboxWriter } from '@infra/database/outbox-writer';
import type { FeedPost } from '../domain/feed-post.type';
import type { ModerationNotices } from '../domain/ports/moderation-notices.port';

const TOPIC = 'notifications.transactional';

/** The notifications target column of a post's route (moderation.md §9). */
const POST_TARGET = {
  feed_listing: 'feedListingId',
  feed_buy_request: 'feedBuyRequestId',
} as const;

/**
 * `ModerationNotices` on the notifications outbox (`notifications.transactional`, payload
 * `{userId, kind}`, the target id and the template's values), keyed
 * `feed-moderation:<actionId>`: one step, one notice.
 */
@Injectable()
export class OutboxModerationNotices implements ModerationNotices {
  constructor(
    @Inject(OutboxWriter)
    private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  sellerApproved(
    n: Readonly<{ actionId: string; userId: string; applicationId: string }>,
  ): Promise<void> {
    return this.write(n.actionId, n.userId, 'feed_seller_approved', {
      feedSellerApplicationId: n.applicationId,
    });
  }

  sellerRejected(
    n: Readonly<{ actionId: string; userId: string; applicationId: string }>,
  ): Promise<void> {
    return this.write(n.actionId, n.userId, 'feed_seller_rejected', {
      feedSellerApplicationId: n.applicationId,
    });
  }

  postRemoved(
    n: Readonly<{ actionId: string; post: FeedPost }>,
  ): Promise<void> {
    return this.write(
      n.actionId,
      n.post.ownerId,
      'feed_listing_removed',
      postValues(n.post),
    );
  }

  postRestored(
    n: Readonly<{ actionId: string; post: FeedPost }>,
  ): Promise<void> {
    return this.write(
      n.actionId,
      n.post.ownerId,
      'feed_listing_restored',
      postValues(n.post),
    );
  }

  warned(n: Readonly<{ actionId: string; userId: string }>): Promise<void> {
    return this.write(n.actionId, n.userId, 'feed_warning', {
      feedUserId: n.userId,
    });
  }

  banned(
    n: Readonly<{ actionId: string; userId: string; reason: string }>,
  ): Promise<void> {
    return this.write(n.actionId, n.userId, 'feed_banned', {
      feedUserId: n.userId,
      reason: n.reason,
    });
  }

  unbanned(n: Readonly<{ actionId: string; userId: string }>): Promise<void> {
    return this.write(n.actionId, n.userId, 'feed_unbanned', {
      feedUserId: n.userId,
    });
  }

  private write(
    actionId: string,
    userId: string,
    kind: string,
    values: Readonly<Record<string, string>>,
  ): Promise<void> {
    return this.outbox.write(`feed-moderation:${actionId}`, TOPIC, {
      userId,
      kind,
      ...values,
    });
  }
}

function postValues(post: FeedPost): Readonly<Record<string, string>> {
  return {
    [POST_TARGET[post.type]]: post.id,
    titleAr: post.title,
    titleEn: post.titleEn,
  };
}
