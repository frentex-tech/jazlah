import { Inject, Injectable } from '@nestjs/common';
import type { AdminFeedBuyRequestCounts } from '../domain/admin-feed-buy-request-counts.type';
import {
  FEED_POST_ADMIN_QUERIES,
  type FeedPostAdminQueries,
} from '../domain/ports/feed-post-admin-queries.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';

/** The admin buy request tab counts, whatever the filters (contract §5.3); `reported`: those with an open report. */
@Injectable()
export class CountAdminFeedBuyRequestsUseCase {
  constructor(
    @Inject(FEED_POST_ADMIN_QUERIES)
    private readonly queries: Pick<FeedPostAdminQueries, 'countBuyRequests'>,
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'openPostIds'>,
  ) {}

  async execute(): Promise<
    AdminFeedBuyRequestCounts & Readonly<{ reported: number }>
  > {
    const [counts, reported] = await Promise.all([
      this.queries.countBuyRequests(),
      this.reports.openPostIds('feed_buy_request'),
    ]);
    return { reported: reported.length, ...counts };
  }
}
