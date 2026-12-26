import { allowedPostActions } from '../domain/allowed-post-actions';
import type { FeedPostType } from '../domain/feed-post-type.type';
import type { FeedReportRepository } from '../domain/ports/feed-report.repository.port';
import type { AdminFeedPostView } from './admin-feed-post-view.type';

/** How many reports a post's admin detail lists (contract §5.3). */
const POST_REPORTS_SHOWN = 20;

/** A listing's or buy request's admin detail (contract §5.3), with moderation's part added to feed's read model. */
export async function loadAdminFeedPostView<
  P extends Readonly<{ id: string; status: string }>,
>(
  reports: Pick<FeedReportRepository, 'countOpenByPosts' | 'listForPost'>,
  type: FeedPostType,
  post: P,
): Promise<AdminFeedPostView<P>> {
  const ref = { type, id: post.id };
  const [open, list] = await Promise.all([
    reports.countOpenByPosts([ref]),
    reports.listForPost(ref, POST_REPORTS_SHOWN),
  ]);
  return {
    post,
    openReports: open.get(post.id) ?? 0,
    reports: list,
    allowedActions: allowedPostActions(post.status),
  };
}
