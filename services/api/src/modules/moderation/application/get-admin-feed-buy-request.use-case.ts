import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import {
  FEED_POST_ADMIN_QUERIES,
  type FeedPostAdminQueries,
} from '../domain/ports/feed-post-admin-queries.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import type { AdminFeedPostView } from './admin-feed-post-view.type';
import { loadAdminFeedPostView } from './load-admin-feed-post-view';

/** A buy request's admin detail (contract §5.3), also what its remove and restore answer; NOT_FOUND for none or a deleted one. */
@Injectable()
export class GetAdminFeedBuyRequestUseCase {
  constructor(
    @Inject(FEED_POST_ADMIN_QUERIES)
    private readonly queries: Pick<FeedPostAdminQueries, 'findBuyRequest'>,
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<
      FeedReportRepository,
      'countOpenByPosts' | 'listForPost'
    >,
  ) {}

  async execute(id: string): Promise<AdminFeedPostView<AdminFeedBuyRequest>> {
    const post = await this.queries.findBuyRequest(id);
    if (post === null) throw new AppError(ErrorCode.NOT_FOUND);
    return loadAdminFeedPostView(this.reports, 'feed_buy_request', post);
  }
}
