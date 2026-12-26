import { Inject, Injectable } from '@nestjs/common';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { FeatureFlagsService } from '@modules/settings';
import type {
  FeedBuyRequestNotice,
  FeedListingNotice,
  FeedNotices,
} from '../domain/ports/feed-notices.port';

const TOPIC = 'notifications.transactional';

/**
 * `FeedNotices` on the notifications outbox (`notifications.transactional`, feed.md §7).
 * Keys: a listing's notices by its `expiresAt` (a renewed listing warns and expires
 * again), a respond once per request and seller. Writes nothing while `feed` is off (§1).
 */
@Injectable()
export class OutboxFeedNotices implements FeedNotices {
  constructor(
    @Inject(OutboxWriter)
    private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(FeatureFlagsService)
    private readonly flags: Pick<FeatureFlagsService, 'isEnabled'>,
  ) {}

  listingExpiring(listing: FeedListingNotice): Promise<void> {
    const expiresAt = listing.expiresAt.toISOString();
    return this.write(
      `feed-listing-expiring:${listing.listingId}:${expiresAt}`,
      { ...this.listing(listing, 'feed_listing_expiring'), expiresAt },
    );
  }

  listingExpired(listing: FeedListingNotice): Promise<void> {
    return this.write(
      `feed-listing-expired:${listing.listingId}:${listing.expiresAt.toISOString()}`,
      this.listing(listing, 'feed_listing_expired'),
    );
  }

  buyRequestResponded(
    request: FeedBuyRequestNotice,
    sellerId: string,
  ): Promise<void> {
    return this.write(
      `feed-buy-request-responded:${request.requestId}:${sellerId}`,
      {
        userId: request.requesterId,
        feedBuyRequestId: request.requestId,
        conversationId: request.conversationId,
        kind: 'feed_buy_request_responded',
        titleAr: request.titleAr,
        titleEn: request.titleEn,
      },
    );
  }

  private async write(
    key: string,
    payload: Readonly<Record<string, string>>,
  ): Promise<void> {
    if (!(await this.flags.isEnabled('feed'))) return;
    await this.outbox.write(key, TOPIC, payload);
  }

  private listing(
    listing: FeedListingNotice,
    kind: string,
  ): Readonly<Record<string, string>> {
    return {
      userId: listing.sellerId,
      feedListingId: listing.listingId,
      kind,
      title: listing.title,
    };
  }
}
