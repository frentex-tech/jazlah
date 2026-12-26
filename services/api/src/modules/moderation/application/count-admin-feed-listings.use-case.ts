import { Inject, Injectable } from '@nestjs/common';
import type { AdminFeedListingCounts } from '../domain/admin-feed-listing-counts.type';
import {
  FEED_POST_ADMIN_QUERIES,
  type FeedPostAdminQueries,
} from '../domain/ports/feed-post-admin-queries.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';

/** The admin listing tab counts, whatever the filters (contract §5.3); `reported`: those with an open report. */
@Injectable()
export class CountAdminFeedListingsUseCase {
  constructor(
    @Inject(FEED_POST_ADMIN_QUERIES)
    private readonly queries: Pick<FeedPostAdminQueries, 'countListings'>,
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'openPostIds'>,
  ) {}

  async execute(): Promise<
    AdminFeedListingCounts & Readonly<{ reported: number }>
  > {
    const [counts, reported] = await Promise.all([
      this.queries.countListings(),
      this.reports.openPostIds('feed_listing'),
    ]);
    return { reported: reported.length, ...counts };
  }
}
