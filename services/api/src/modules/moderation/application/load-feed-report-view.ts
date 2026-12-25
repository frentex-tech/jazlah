import { allowedPostActions } from '../domain/allowed-post-actions';
import { allowedReportActions } from '../domain/allowed-report-actions';
import type { AdminFeedReport } from '../domain/admin-feed-report.type';
import type { FeedPosts } from '../domain/ports/feed-posts.port';
import type { FeedReportRepository } from '../domain/ports/feed-report.repository.port';
import type { ModerationActionLog } from '../domain/ports/moderation-action-log.port';
import type { FeedReportView } from './feed-report-view.type';

/** A report's admin detail (contract §5.4), read after any change. */
export async function loadFeedReportView(
  sources: Readonly<{
    reports: Pick<FeedReportRepository, 'countEarlierAgainst'>;
    log: Pick<ModerationActionLog, 'listForReport'>;
    posts: Pick<FeedPosts, 'find'>;
  }>,
  report: AdminFeedReport,
): Promise<FeedReportView> {
  const [actions, post, previousReports] = await Promise.all([
    sources.log.listForReport(report.id),
    sources.posts.find(report.context),
    sources.reports.countEarlierAgainst(
      report.reportedUserId,
      report.createdAt,
    ),
  ]);
  return {
    report,
    contextStatus: post?.status ?? null,
    previousReports,
    actions,
    allowedActions: allowedReportActions({
      status: report.status,
      hasWarned: actions.some((step) => step.kind === 'report_warned'),
      reportedUserBanned: report.reportedUser.feedBanned,
      // A conversation report against the buyer cannot remove the seller's post (§3.2).
      contextRemovable:
        post !== null &&
        post.ownerId === report.reportedUserId &&
        allowedPostActions(post.status).includes('remove'),
    }),
  };
}
