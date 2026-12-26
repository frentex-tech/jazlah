import { Injectable } from '@nestjs/common';
import { FeedSellerApplicationsForModeration } from '@modules/feed';
import { UsersService } from '@modules/users';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminSellerApplication } from '../domain/admin-seller-application.type';
import type { SellerApplicationFilter } from '../domain/seller-application-filter.type';
import type { SellerApplicationForDecision } from '../domain/seller-application-for-decision.type';
import type { SellerApplicationStatus } from '../domain/seller-application-status.type';
import type { SellerRejectionReason } from '../domain/seller-rejection-reason.type';
import type { FeedSellerApplications } from '../domain/ports/feed-seller-applications.port';

/** `FeedSellerApplications` on feed's exported `FeedSellerApplicationsForModeration` (feed never imports moderation). */
@Injectable()
export class FeedExportSellerApplications implements FeedSellerApplications {
  constructor(
    private readonly feed: FeedSellerApplicationsForModeration,
    private readonly users: UsersService,
  ) {}

  async list(
    filter: SellerApplicationFilter,
    page: PageRequest,
  ): Promise<Page<AdminSellerApplication>> {
    const found = await this.feed.list(filter, page);
    return { ...found, items: await this.withBans(found.items) };
  }
  async find(id: string): Promise<AdminSellerApplication | null> {
    const found = await this.feed.find(id);
    return found === null ? null : ((await this.withBans([found]))[0] ?? null);
  }
  counts(): Promise<Record<SellerApplicationStatus, number>> {
    return this.feed.counts();
  }
  lockForWrite(id: string): Promise<SellerApplicationForDecision | null> {
    return this.feed.lockForWrite(id);
  }
  approve(
    id: string,
    decision: Readonly<{ actorId: string; at: Date }>,
  ): Promise<void> {
    return this.feed.approve(id, decision);
  }
  reject(
    id: string,
    decision: Readonly<{
      reasonCode: SellerRejectionReason;
      note: string | null;
      actorId: string;
      at: Date;
    }>,
  ): Promise<void> {
    return this.feed.reject(id, decision);
  }

  /** Each applicant's `feedBanned` from users. */
  private async withBans(
    items: Awaited<
      ReturnType<FeedSellerApplicationsForModeration['list']>
    >['items'],
  ): Promise<AdminSellerApplication[]> {
    const bans = await this.users.feedBansOf(items.map((i) => i.applicant.id));
    return items.map((i) => ({
      ...i,
      applicant: {
        ...i.applicant,
        feedBanned: bans.get(i.applicant.id)?.feedBanned === true,
      },
    }));
  }
}
