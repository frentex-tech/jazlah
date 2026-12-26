import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import type { FeedPostRemoval } from '../domain/feed-post-removal.type';
import type { FeedPostRemovals } from '../domain/ports/feed-post-removals.port';

const CLEARED = {
  removedAt: null,
  removedReasonCode: null,
  removedNote: null,
  removedBy: null,
} as const;

/** `FeedPostRemovals` on `feed_listings` and `feed_buy_requests`. */
@Injectable()
export class PrismaFeedPostRemovals implements FeedPostRemovals {
  constructor(private readonly db: DbContext) {}

  async remove(ref: FeedPostRef, removal: FeedPostRemoval): Promise<void> {
    const data = {
      status: 'removed',
      removedAt: removal.at,
      removedReasonCode: removal.reasonCode,
      removedNote: removal.note,
      removedBy: removal.actorId,
    } as const;
    await this.query(() =>
      ref.type === 'feed_listing'
        ? this.db.client.feedListing.update({
            where: { id: ref.id },
            data,
            select: { id: true },
          })
        : this.db.client.feedBuyRequest.update({
            where: { id: ref.id },
            data,
            select: { id: true },
          }),
    );
  }

  async restoreListing(
    id: string,
    status: 'active' | 'expired',
  ): Promise<void> {
    await this.query(() =>
      this.db.client.feedListing.update({
        where: { id },
        data: { status, ...CLEARED },
        select: { id: true },
      }),
    );
  }

  async restoreBuyRequest(
    id: string,
    status: 'open' | 'expired',
  ): Promise<void> {
    await this.query(() =>
      this.db.client.feedBuyRequest.update({
        where: { id },
        data: { status, ...CLEARED },
        select: { id: true },
      }),
    );
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
