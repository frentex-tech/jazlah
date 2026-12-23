import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { MediaService } from '@modules/media';
import { assertCmsImages } from './assert-cms-images';
import { assertCmsWindow } from './assert-cms-window';
import { bannerAuditLabel } from './banner-audit-label';
import { bannerSnapshot } from './banner-snapshot';
import type { BannerRow } from './banner-row.type';
import type { CmsActor } from './cms-actor.type';
import { CMS_AUDIT } from './cms-audit-actions.constants';
import type { BannerListResponseDto } from './dto/banner-list-response.dto';
import type { BannerResponseDto } from './dto/banner-response.dto';
import type { CreateBannerDto } from './dto/create-banner.dto';
import type { UpdateBannerDto } from './dto/update-banner.dto';
import { imageIdsOf } from './image-ids-of';
import { isLive } from './is-live';
import { CmsLinkTargets } from './cms-link-targets.service';
import { toLinkColumns } from './to-link-columns';
import { toLinkResponse } from './to-link-response';

/**
 * The home banners as the admin manages them (CMS-API-1): list, create, change, delete.
 * Every change is audited; a change locks the banner's row first.
 */
@Injectable()
export class AdminBannersService {
  constructor(
    private readonly linkTargets: CmsLinkTargets,
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
    private readonly media: MediaService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async list(): Promise<BannerListResponseDto> {
    const rows = await this.db.client.cmsBanner.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return { items: await this.toResponses(rows) };
  }

  async create(
    body: CreateBannerDto,
    actor: CmsActor,
  ): Promise<BannerResponseDto> {
    const startsAt = body.startsAt == null ? null : new Date(body.startsAt);
    const endsAt = body.endsAt == null ? null : new Date(body.endsAt);
    assertCmsWindow(startsAt, endsAt);
    const link = toLinkColumns(body.link ?? null);
    await this.linkTargets.assert(link);
    await assertCmsImages(this.media, imageIdsOf(body));
    const row = await this.transactions.run(async () => {
      const created = await this.db.client.cmsBanner.create({
        data: {
          imageArId: body.imageArId,
          imageEnId: body.imageEnId,
          phoneImageArId: body.phoneImageArId,
          phoneImageEnId: body.phoneImageEnId,
          ...link,
          startsAt,
          endsAt,
          sortOrder: body.sortOrder ?? 0,
          isActive: body.isActive ?? true,
        },
      });
      await this.audit.write({
        actorId: actor.userId,
        ...CMS_AUDIT.bannerCreated,
        entityId: created.id,
        entityLabel: bannerAuditLabel(created),
        before: null,
        after: bannerSnapshot(created),
        ip: actor.ip,
      });
      return created;
    });
    const [response] = await this.toResponses([row]);
    return response;
  }

  async update(
    id: string,
    body: UpdateBannerDto,
    actor: CmsActor,
  ): Promise<BannerResponseDto> {
    await assertCmsImages(this.media, imageIdsOf(body));
    const link = body.link === undefined ? {} : toLinkColumns(body.link);
    await this.linkTargets.assert(link);
    const row = await this.transactions.run(async () => {
      const before = await this.lock(id);
      const startsAt =
        body.startsAt === undefined
          ? before.startsAt
          : body.startsAt === null
            ? null
            : new Date(body.startsAt);
      const endsAt =
        body.endsAt === undefined
          ? before.endsAt
          : body.endsAt === null
            ? null
            : new Date(body.endsAt);
      assertCmsWindow(startsAt, endsAt);
      const after = await this.db.client.cmsBanner.update({
        where: { id },
        data: {
          imageArId: body.imageArId,
          imageEnId: body.imageEnId,
          phoneImageArId: body.phoneImageArId,
          phoneImageEnId: body.phoneImageEnId,
          ...link,
          startsAt,
          endsAt,
          sortOrder: body.sortOrder,
          isActive: body.isActive,
        },
      });
      await this.audit.write({
        actorId: actor.userId,
        ...CMS_AUDIT.bannerUpdated,
        entityId: id,
        entityLabel: bannerAuditLabel(after),
        before: bannerSnapshot(before),
        after: bannerSnapshot(after),
        ip: actor.ip,
      });
      return after;
    });
    const [response] = await this.toResponses([row]);
    return response;
  }

  async remove(id: string, actor: CmsActor): Promise<void> {
    await this.transactions.run(async () => {
      const before = await this.lock(id);
      await this.db.client.cmsBanner.delete({ where: { id } });
      await this.audit.write({
        actorId: actor.userId,
        ...CMS_AUDIT.bannerDeleted,
        entityId: id,
        entityLabel: bannerAuditLabel(before),
        before: bannerSnapshot(before),
        after: null,
        ip: actor.ip,
      });
    });
  }

  /** The banner, its row locked for the rest of the transaction; NOT_FOUND for none. */
  private async lock(id: string): Promise<BannerRow> {
    await this.db.client.$queryRaw`
      SELECT "id" FROM "cms_banners" WHERE "id" = ${id}::uuid FOR UPDATE`;
    const row = await this.db.client.cmsBanner.findUnique({ where: { id } });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return row;
  }

  private async toResponses(
    rows: readonly BannerRow[],
  ): Promise<BannerResponseDto[]> {
    const urls = await this.media.getPublicUrls(
      rows.flatMap((row) => imageIdsOf(row)),
    );
    const now = this.clock.now();
    return rows.map((row) => ({
      id: row.id,
      imageArId: row.imageArId,
      imageEnId: row.imageEnId,
      imageArUrl: urls.get(row.imageArId) ?? null,
      imageEnUrl: urls.get(row.imageEnId) ?? null,
      phoneImageArId: row.phoneImageArId,
      phoneImageEnId: row.phoneImageEnId,
      phoneImageArUrl: urls.get(row.phoneImageArId ?? '') ?? null,
      phoneImageEnUrl: urls.get(row.phoneImageEnId ?? '') ?? null,
      link: toLinkResponse(row),
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      isLive: isLive(row, now),
      createdAt: row.createdAt,
    }));
  }
}
