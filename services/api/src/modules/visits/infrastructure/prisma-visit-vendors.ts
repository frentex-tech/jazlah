import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { MediaService } from '@modules/media';
import type { VisitVendors } from '../domain/ports/visit-vendors.port';
import type { VisitVendorProfile } from '../domain/visit-vendor-profile.type';
import { VisitScheduleMapper } from './visit-schedule.mapper';

type VendorWhere = NonNullable<
  NonNullable<Parameters<DbContext['client']['vendor']['findMany']>[0]>['where']
>;

const SELECT = {
  ...VisitScheduleMapper.VENDOR_SELECT,
  nameAr: true,
  nameEn: true,
  city: true,
  isPlatform: true,
  logoMediaId: true,
  coverMediaId: true,
  ratingCount: true,
  ratingStarsTotal: true,
  createdAt: true,
} as const;

/**
 * `VisitVendors` on `vendors`, ordered platform first, then `name_ar`, then id. The
 * shared cursor carries the last vendor's id; the next page starts after that vendor's
 * (platform, name, id), read again (a rename between pages may move one vendor).
 */
@Injectable()
export class PrismaVisitVendors implements VisitVendors {
  constructor(
    private readonly db: DbContext,
    private readonly media: MediaService,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  listOffered(page: PageRequest): Promise<Page<VisitVendorProfile>> {
    return this.list(
      {
        status: 'active',
        visitsEnabled: true,
        farmLatitude: { not: null },
        farmLongitude: { not: null },
      },
      page,
    );
  }

  listAll(
    visitsEnabled: boolean | null,
    page: PageRequest,
  ): Promise<Page<VisitVendorProfile>> {
    return this.list(visitsEnabled === null ? {} : { visitsEnabled }, page);
  }

  private async list(
    filter: VendorWhere,
    page: PageRequest,
  ): Promise<Page<VisitVendorProfile>> {
    const after = await this.after(page.cursor?.id ?? null);
    const rows = await this.query(() =>
      this.db.client.vendor.findMany({
        where: { AND: [filter, after] },
        orderBy: [{ isPlatform: 'desc' }, { nameAr: 'asc' }, { id: 'asc' }],
        take: page.limit + 1,
        select: SELECT,
      }),
    );
    const imageIds = rows.flatMap((row) =>
      [row.logoMediaId, row.coverMediaId].flatMap((id) =>
        id === null ? [] : [id],
      ),
    );
    const urls =
      imageIds.length === 0
        ? new Map<string, string>()
        : await this.media.getPublicUrls(imageIds);
    const ratingsShown = await this.flags.isEnabled('ratings');
    const result = toPage(rows, page.limit);
    return {
      items: result.items.map((row) => ({
        config: VisitScheduleMapper.toConfig(row),
        name: { ar: row.nameAr, en: row.nameEn },
        logoUrl:
          row.logoMediaId === null ? null : (urls.get(row.logoMediaId) ?? null),
        coverImageUrl:
          row.coverMediaId === null
            ? null
            : (urls.get(row.coverMediaId) ?? null),
        city: row.city,
        isPlatform: row.isPlatform,
        // shortcut: the vendors module's PrismaVendorRatings rule (one decimal), repeated
        // because vendors exports no ratings reader; use one if VendorDirectory gains it.
        ratingAverage:
          !ratingsShown || row.ratingCount === 0
            ? null
            : Math.round((row.ratingStarsTotal * 10) / row.ratingCount) / 10,
        ratingCount:
          !ratingsShown || row.ratingCount === 0 ? null : row.ratingCount,
        createdAt: row.createdAt,
      })),
      nextCursor: result.nextCursor,
    };
  }

  /** The rows after the cursor's vendor in the list order; every row for the first page. */
  private async after(cursorId: string | null): Promise<VendorWhere> {
    if (cursorId === null) return {};
    const last = await this.query(() =>
      this.db.client.vendor.findUnique({
        where: { id: cursorId },
        select: { isPlatform: true, nameAr: true },
      }),
    );
    if (last === null) return {};
    const laterInGroup = {
      isPlatform: last.isPlatform,
      OR: [
        { nameAr: { gt: last.nameAr } },
        { nameAr: last.nameAr, id: { gt: cursorId } },
      ],
    };
    return last.isPlatform
      ? { OR: [laterInGroup, { isPlatform: false }] }
      : laterInGroup;
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
