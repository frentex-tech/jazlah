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
import type { CmsActor } from './cms-actor.type';
import { CMS_AUDIT } from './cms-audit-actions.constants';
import type { CreatePopupDto } from './dto/create-popup.dto';
import type { PopupListResponseDto } from './dto/popup-list-response.dto';
import type { PopupResponseDto } from './dto/popup-response.dto';
import type { UpdatePopupDto } from './dto/update-popup.dto';
import { isLive } from './is-live';
import type { PopupRow } from './popup-row.type';
import { popupSnapshot } from './popup-snapshot';
import { CmsLinkTargets } from './cms-link-targets.service';
import { toLinkColumns } from './to-link-columns';
import { toLinkResponse } from './to-link-response';

/**
 * The pop-ups as the admin manages them (CMS-API-1): list, create, change, delete.
 * Every change is audited; a change locks the pop-up's row first.
 */
@Injectable()
export class AdminPopupsService {
  constructor(
    private readonly linkTargets: CmsLinkTargets,
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
    private readonly media: MediaService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async list(): Promise<PopupListResponseDto> {
    const rows = await this.db.client.cmsPopup.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return { items: await this.toResponses(rows) };
  }

  async create(
    body: CreatePopupDto,
    actor: CmsActor,
  ): Promise<PopupResponseDto> {
    const startsAt = body.startsAt == null ? null : new Date(body.startsAt);
    const endsAt = body.endsAt == null ? null : new Date(body.endsAt);
    assertCmsWindow(startsAt, endsAt);
    const link = toLinkColumns(body.link ?? null);
    await this.linkTargets.assert(link);
    await assertCmsImages(
      this.media,
      body.imageId == null ? [] : [body.imageId],
    );
    const row = await this.transactions.run(async () => {
      const created = await this.db.client.cmsPopup.create({
        data: {
          titleAr: body.titleAr,
          titleEn: body.titleEn,
          bodyAr: body.bodyAr,
          bodyEn: body.bodyEn,
          imageId: body.imageId ?? null,
          ...link,
          frequency: body.frequency ?? 'once',
          audience: body.audience ?? 'all',
          startsAt,
          endsAt,
          isActive: body.isActive ?? true,
        },
      });
      await this.audit.write({
        actorId: actor.userId,
        ...CMS_AUDIT.popupCreated,
        entityId: created.id,
        entityLabel: created.titleAr,
        before: null,
        after: popupSnapshot(created),
        ip: actor.ip,
      });
      return created;
    });
    return this.toResponse(row);
  }

  async update(
    id: string,
    body: UpdatePopupDto,
    actor: CmsActor,
  ): Promise<PopupResponseDto> {
    await assertCmsImages(
      this.media,
      body.imageId == null ? [] : [body.imageId],
    );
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
      const after = await this.db.client.cmsPopup.update({
        where: { id },
        data: {
          titleAr: body.titleAr,
          titleEn: body.titleEn,
          bodyAr: body.bodyAr,
          bodyEn: body.bodyEn,
          imageId: body.imageId,
          ...link,
          frequency: body.frequency,
          audience: body.audience,
          startsAt,
          endsAt,
          isActive: body.isActive,
        },
      });
      await this.audit.write({
        actorId: actor.userId,
        ...CMS_AUDIT.popupUpdated,
        entityId: id,
        entityLabel: after.titleAr,
        before: popupSnapshot(before),
        after: popupSnapshot(after),
        ip: actor.ip,
      });
      return after;
    });
    return this.toResponse(row);
  }

  async remove(id: string, actor: CmsActor): Promise<void> {
    await this.transactions.run(async () => {
      const before = await this.lock(id);
      await this.db.client.cmsPopup.delete({ where: { id } });
      await this.audit.write({
        actorId: actor.userId,
        ...CMS_AUDIT.popupDeleted,
        entityId: id,
        entityLabel: before.titleAr,
        before: popupSnapshot(before),
        after: null,
        ip: actor.ip,
      });
    });
  }

  /** The pop-up, its row locked for the rest of the transaction; NOT_FOUND for none. */
  private async lock(id: string): Promise<PopupRow> {
    await this.db.client.$queryRaw`
      SELECT "id" FROM "cms_popups" WHERE "id" = ${id}::uuid FOR UPDATE`;
    const row = await this.db.client.cmsPopup.findUnique({ where: { id } });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return row;
  }

  private async toResponse(row: PopupRow): Promise<PopupResponseDto> {
    const [response] = await this.toResponses([row]);
    return response;
  }

  private async toResponses(
    rows: readonly PopupRow[],
  ): Promise<PopupResponseDto[]> {
    const urls = await this.media.getPublicUrls(
      rows.flatMap((row) => (row.imageId === null ? [] : [row.imageId])),
    );
    const now = this.clock.now();
    return rows.map((row) => ({
      id: row.id,
      titleAr: row.titleAr,
      titleEn: row.titleEn,
      bodyAr: row.bodyAr,
      bodyEn: row.bodyEn,
      imageId: row.imageId,
      imageUrl: row.imageId === null ? null : (urls.get(row.imageId) ?? null),
      link: toLinkResponse(row),
      frequency: row.frequency as PopupResponseDto['frequency'],
      audience: row.audience as PopupResponseDto['audience'],
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      isActive: row.isActive,
      isLive: isLive(row, now),
      createdAt: row.createdAt,
    }));
  }
}
