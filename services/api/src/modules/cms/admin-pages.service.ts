import { Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { CmsActor } from './cms-actor.type';
import { CMS_AUDIT } from './cms-audit-actions.constants';
import type { PageListResponseDto } from './dto/page-list-response.dto';
import type { PageResponseDto } from './dto/page-response.dto';
import type { UpdatePageDto } from './dto/update-page.dto';
import type { PAGE_SLUGS } from './page-slugs.constants';
import { toPageResponse } from './to-page-response';

/**
 * The static pages as the admin writes them (CMS-API-1): the first save creates a page
 * at version 1, each later save adds one. Audited with the versions (not the text).
 */
@Injectable()
export class AdminPagesService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
  ) {}

  async list(): Promise<PageListResponseDto> {
    const rows = await this.db.client.cmsPage.findMany({
      orderBy: { slug: 'asc' },
    });
    return { items: rows.map(toPageResponse) };
  }

  async save(
    slug: (typeof PAGE_SLUGS)[number],
    body: UpdatePageDto,
    actor: CmsActor,
  ): Promise<PageResponseDto> {
    const row = await this.transactions.run(async () => {
      const saved = await this.db.client.cmsPage.upsert({
        where: { slug },
        create: { slug, contentAr: body.contentAr, contentEn: body.contentEn },
        update: {
          contentAr: body.contentAr,
          contentEn: body.contentEn,
          version: { increment: 1 },
        },
      });
      await this.audit.write({
        actorId: actor.userId,
        ...CMS_AUDIT.pageUpdated,
        entityId: saved.id,
        entityLabel: slug,
        before:
          saved.version === 1 ? null : { version: String(saved.version - 1) },
        after: { version: String(saved.version) },
        ip: actor.ip,
      });
      return saved;
    });
    return toPageResponse(row);
  }
}
