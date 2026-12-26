import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import {
  FEED_POST_ADMIN_QUERIES,
  type FeedPostAdminQueries,
} from '../domain/ports/feed-post-admin-queries.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import type { AdminFeedPostItem } from './admin-feed-post-item.type';
import type { AdminFeedBuyRequestListQuery } from './admin-feed-buy-request-list-query.type';
import { withOpenReports } from './with-open-reports';

/** The admin buy requests, newest first (contract §5.3), each with its open reports; `reported=true` keeps those with an open report. */
@Injectable()
export class ListAdminFeedBuyRequestsUseCase {
  constructor(
    @Inject(FEED_POST_ADMIN_QUERIES)
    private readonly queries: Pick<FeedPostAdminQueries, 'listBuyRequests'>,
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<
      FeedReportRepository,
      'openPostIds' | 'countOpenByPosts'
    >,
  ) {}

  async execute(
    query: AdminFeedBuyRequestListQuery,
    page: PageRequest,
  ): Promise<Page<AdminFeedPostItem<AdminFeedBuyRequest>>> {
    const { reported, ...filter } = query;
    const ids =
      reported === true
        ? await this.reports.openPostIds('feed_buy_request')
        : undefined;
    return withOpenReports(
      this.reports,
      'feed_buy_request',
      await this.queries.listBuyRequests({ ...filter, ids }, page),
    );
  }
}
