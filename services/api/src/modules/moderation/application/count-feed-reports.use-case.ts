import { Inject, Injectable } from '@nestjs/common';
import type { FeedReportCounts } from '../domain/feed-report-counts.type';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';

/** Reports per target type and tab, whatever the filters (contract §5.4). */
@Injectable()
export class CountFeedReportsUseCase {
  constructor(
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'counts'>,
  ) {}

  execute(): Promise<FeedReportCounts> {
    return this.reports.counts();
  }
}
