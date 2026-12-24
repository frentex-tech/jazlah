import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { DbContext } from '@infra/database/db-context';
import { MediaService } from '@modules/media';
import { GetCustomerOrderSummariesUseCase } from '@modules/orders';
import type { PageResponseDto } from './dto/page-response.dto';
import type { PublicBannerListResponseDto } from './dto/public-banner-list-response.dto';
import type { PublicPopupListResponseDto } from './dto/public-popup-list-response.dto';
import { imageIdsOf } from './image-ids-of';
import type { PAGE_SLUGS } from './page-slugs.constants';
import type { PopupRow } from './popup-row.type';
import { toLinkResponse } from './to-link-response';
import { toPageResponse } from './to-page-response';

/**
 * What the app shows (CMS-API-1): the live banners, the pop-ups due for a guest or a
 * customer, a customer seeing one, and the static pages. Live: switched on and now
 * within [startsAt, endsAt); a pop-up's day is the Riyadh day.
 */
@Injectable()
export class CmsFeedService {
  constructor(
    private readonly db: DbContext,
    private readonly media: MediaService,
    private readonly orderSummaries: GetCustomerOrderSummariesUseCase,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async banners(): Promise<PublicBannerListResponseDto> {
    const rows = await this.db.client.cmsBanner.findMany({
      where: this.liveWhere(),
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    const urls = await this.media.getPublicUrls(
      rows.flatMap((row) => imageIdsOf(row)),
    );
    return {
      // A banner whose image is gone is left out rather than shown blank.
      items: rows.flatMap((row) => {
        const imageArUrl = urls.get(row.imageArId);
        const imageEnUrl = urls.get(row.imageEnId);
        return imageArUrl === undefined || imageEnUrl === undefined
          ? []
          : [
              {
                id: row.id,
                imageArUrl,
                imageEnUrl,
                phoneImageArUrl: urls.get(row.phoneImageArId ?? '') ?? null,
                phoneImageEnUrl: urls.get(row.phoneImageEnId ?? '') ?? null,
                link: toLinkResponse(row),
              },
            ];
      }),
    };
  }

  /** For a guest: every live pop-up (guests count as new); the app keeps what was seen. */
  async guestPopups(): Promise<PublicPopupListResponseDto> {
    const rows = await this.db.client.cmsPopup.findMany({
      where: this.liveWhere(),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return this.toPopups(rows);
  }

  /** For a customer: the live pop-ups of their audience not yet seen as often as their frequency allows. */
  async customerPopups(userId: string): Promise<PublicPopupListResponseDto> {
    const rows = await this.db.client.cmsPopup.findMany({
      where: await this.offeredTo(userId),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return this.toPopups(rows);
  }

  /**
   * Records that the customer saw the pop-up today (Riyadh); again the same day changes
   * nothing. NOT_FOUND unless it is one offered to them: live, of their audience and due
   * (a once pop-up seen before, or a daily one seen today, counts as already recorded).
   */
  async markSeen(userId: string, popupId: string): Promise<void> {
    const popup = await this.db.client.cmsPopup.findFirst({
      where: { ...(await this.offeredTo(userId, false)), id: popupId },
      select: { id: true },
    });
    if (popup === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    await this.db.client.cmsPopupView.createMany({
      data: [{ popupId, userId, seenOn: this.today() }],
      skipDuplicates: true,
    });
  }

  /** A written page; NOT_FOUND until the admin saves it. */
  async page(slug: (typeof PAGE_SLUGS)[number]): Promise<PageResponseDto> {
    const row = await this.db.client.cmsPage.findUnique({ where: { slug } });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return toPageResponse(row);
  }

  /** The pop-ups offered to this customer now: live, of their audience, and (`due`) not yet seen as often as their frequency allows. */
  private async offeredTo(userId: string, due = true) {
    const summaries = await this.orderSummaries.execute([userId]);
    const isNew = (summaries.get(userId)?.ordersCount ?? 0) === 0;
    const today = this.today();
    return {
      ...this.liveWhere(),
      audience: isNew ? { in: ['all', 'new'] } : 'all',
      ...(due && {
        NOT: [
          { frequency: 'once', views: { some: { userId } } },
          { frequency: 'daily', views: { some: { userId, seenOn: today } } },
        ],
      }),
    };
  }

  private liveWhere() {
    const now = this.clock.now();
    return {
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ],
    };
  }

  /** Today's Riyadh date as the `@db.Date` value Prisma stores (midnight UTC of that date). */
  private today(): Date {
    return new Date(`${RiyadhCalendar.dateOf(this.clock.now())}T00:00:00.000Z`);
  }

  private async toPopups(
    rows: readonly PopupRow[],
  ): Promise<PublicPopupListResponseDto> {
    const urls = await this.media.getPublicUrls(
      rows.flatMap((row) => (row.imageId === null ? [] : [row.imageId])),
    );
    return {
      items: rows.map((row) => ({
        id: row.id,
        titleAr: row.titleAr,
        titleEn: row.titleEn,
        bodyAr: row.bodyAr,
        bodyEn: row.bodyEn,
        imageUrl: row.imageId === null ? null : (urls.get(row.imageId) ?? null),
        link: toLinkResponse(row),
        frequency: row.frequency as 'once' | 'daily' | 'every_open',
      })),
    };
  }
}
