import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminFeedListing } from '../domain/admin-feed-listing.type';
import {
  FEED_POST_ADMIN_QUERIES,
  type FeedPostAdminQueries,
} from '../domain/ports/feed-post-admin-queries.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import type { AdminFeedPostItem } from './admin-feed-post-item.type';
import type { AdminFeedListingListQuery } from './admin-feed-listing-list-query.type';
import { withOpenReports } from './with-open-reports';

/** The admin listings, newest first (contract §5.3), each with its open reports; `reported=true` keeps those with an open report. */
@Injectable()
export class ListAdminFeedListingsUseCase {
  constructor(
    @Inject(FEED_POST_ADMIN_QUERIES)
    private readonly queries: Pick<FeedPostAdminQueries, 'listListings'>,
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<
      FeedReportRepository,
      'openPostIds' | 'countOpenByPosts'
    >,
  ) {}

  async execute(
    query: AdminFeedListingListQuery,
    page: PageRequest,
  ): Promise<Page<AdminFeedPostItem<AdminFeedListing>>> {
    const { reported, ...filter } = query;
    const ids =
      reported === true
        ? await this.reports.openPostIds('feed_listing')
        : undefined;
    return withOpenReports(
      this.reports,
      'feed_listing',
      await this.queries.listListings({ ...filter, ids }, page),
    );
  }
}
