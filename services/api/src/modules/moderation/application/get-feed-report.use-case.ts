import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FEED_POSTS, type FeedPosts } from '../domain/ports/feed-posts.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import {
  MODERATION_ACTION_LOG,
  type ModerationActionLog,
} from '../domain/ports/moderation-action-log.port';
import type { FeedReportView } from './feed-report-view.type';
import { loadFeedReportView } from './load-feed-report-view';

/** A report's admin detail (contract §5.4); NOT_FOUND for none. */
@Injectable()
export class GetFeedReportUseCase {
  constructor(
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<
      FeedReportRepository,
      'findForAdmin' | 'countEarlierAgainst'
    >,
    @Inject(MODERATION_ACTION_LOG)
    private readonly log: Pick<ModerationActionLog, 'listForReport'>,
    @Inject(FEED_POSTS) private readonly posts: Pick<FeedPosts, 'find'>,
  ) {}

  async execute(id: string): Promise<FeedReportView> {
    const report = await this.reports.findForAdmin(id);
    if (report === null) throw new AppError(ErrorCode.NOT_FOUND);
    const { reports, log, posts } = this;
    return loadFeedReportView({ reports, log, posts }, report);
  }
}
