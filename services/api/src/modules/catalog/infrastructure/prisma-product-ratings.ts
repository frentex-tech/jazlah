import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { ProductRating } from '../domain/product-rating.type';
import type { ProductRatings } from '../domain/ports/product-ratings.port';

/** ProductRatings on the `rating_count` and `rating_stars_total` columns of products. */
@Injectable()
export class PrismaProductRatings implements ProductRatings {
  constructor(
    private readonly db: DbContext,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async shownOf(
    productIds: readonly string[],
  ): Promise<ReadonlyMap<string, ProductRating> | null> {
    if (!(await this.flags.isEnabled('ratings'))) return null;
    if (productIds.length === 0) return new Map();
    const rows = await this.db.client.product
      .findMany({
        where: { id: { in: [...productIds] } },
        select: { id: true, ratingCount: true, ratingStarsTotal: true },
      })
      .catch(mapPrismaError);
    return new Map(
      rows.map((row) => [
        row.id,
        {
          avg:
            row.ratingCount === 0
              ? null
              : Math.round((row.ratingStarsTotal * 10) / row.ratingCount) / 10,
          count: row.ratingCount,
        },
      ]),
    );
  }

  async add(productIds: readonly string[], stars: number): Promise<void> {
    if (productIds.length === 0) return;
    // An increment reads nothing first: concurrent ratings add up without a lock.
    await this.db.client.product
      .updateMany({
        where: { id: { in: [...new Set(productIds)] } },
        data: {
          ratingCount: { increment: 1 },
          ratingStarsTotal: { increment: stars },
        },
      })
      .catch(mapPrismaError);
  }
}
