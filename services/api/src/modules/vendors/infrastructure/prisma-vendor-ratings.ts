import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { VendorRating } from '../domain/vendor-rating.type';
import type { VendorRatings } from '../domain/ports/vendor-ratings.port';

/** VendorRatings on the `rating_count` and `rating_stars_total` columns of vendors. */
@Injectable()
export class PrismaVendorRatings implements VendorRatings {
  constructor(
    private readonly db: DbContext,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async shownOf(
    vendorIds: readonly string[],
  ): Promise<ReadonlyMap<string, VendorRating> | null> {
    if (!(await this.flags.isEnabled('ratings'))) return null;
    if (vendorIds.length === 0) return new Map();
    const rows = await this.db.client.vendor
      .findMany({
        where: { id: { in: [...vendorIds] } },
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

  async add(vendorId: string, stars: number): Promise<void> {
    // An increment reads nothing first: concurrent ratings add up without a lock.
    await this.db.client.vendor
      .update({
        where: { id: vendorId },
        data: {
          ratingCount: { increment: 1 },
          ratingStarsTotal: { increment: stars },
        },
      })
      .catch(mapPrismaError);
  }
}
