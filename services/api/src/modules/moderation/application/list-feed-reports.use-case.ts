import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toLatinDigits } from '@common/text/to-latin-digits';
import type { AdminFeedReport } from '../domain/admin-feed-report.type';
import { parseReportNumber } from '../domain/parse-report-number';
import {
  FEED_POST_ADMIN_QUERIES,
  type FeedPostAdminQueries,
} from '../domain/ports/feed-post-admin-queries.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import type { FeedReportListQuery } from './feed-report-list-query.type';

/**
 * The admin reports queue, newest first (contract §5.4). `q` matches a report number
 * (`2041`, `#2041`, Arabic digits too) or a name; `city` keeps the reports about posts in
 * that city (feed answers which).
 */
@Injectable()
export class ListFeedReportsUseCase {
  constructor(
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'list'>,
    @Inject(FEED_POST_ADMIN_QUERIES)
    private readonly queries: Pick<FeedPostAdminQueries, 'postsInCity'>,
  ) {}

  async execute(
    query: FeedReportListQuery,
    page: PageRequest,
  ): Promise<Page<AdminFeedReport>> {
    const { city, q, ...filter } = query;
    const text = q?.trim();
    return this.reports.list(
      {
        ...filter,
        contexts:
          city === undefined ? undefined : await this.queries.postsInCity(city),
        search:
          text === undefined || text === ''
            ? undefined
            : { text, number: parseReportNumber(toLatinDigits(text)) },
      },
      page,
    );
  }
}
