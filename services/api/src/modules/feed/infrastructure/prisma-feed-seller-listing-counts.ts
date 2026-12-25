import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { FeedListingCounts } from '../domain/feed-listing-counts.type';
import type { FeedSellerListingCounts } from '../domain/ports/feed-seller-listing-counts.port';

/** `FeedSellerListingCounts` on `feed_listings` (index `(seller_id, status)`). */
@Injectable()
export class PrismaFeedSellerListingCounts implements FeedSellerListingCounts {
  constructor(private readonly db: DbContext) {}

  async countsOf(sellerId: string, now: Date): Promise<FeedListingCounts> {
    try {
      const [row] = await this.db.client.$queryRaw<
        { active: number; paused: number; expired: number; removed: number }[]
      >`
        SELECT
          count(*) FILTER (WHERE "status" = 'active' AND "expires_at" > ${now})::int AS "active",
          count(*) FILTER (WHERE "status" = 'paused' AND "expires_at" > ${now})::int AS "paused",
          count(*) FILTER (WHERE "status" = 'expired'
            OR ("status" IN ('active', 'paused') AND "expires_at" <= ${now}))::int AS "expired",
          count(*) FILTER (WHERE "status" = 'removed')::int AS "removed"
        FROM "feed_listings"
        WHERE "seller_id" = ${sellerId}::uuid AND "status" <> 'deleted'`;
      return row ?? { active: 0, paused: 0, expired: 0, removed: 0 };
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
