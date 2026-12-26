import type { Page } from '@common/pagination/page.type';
import type { FeedPostType } from '../domain/feed-post-type.type';
import type { FeedReportRepository } from '../domain/ports/feed-report.repository.port';
import type { AdminFeedPostItem } from './admin-feed-post-item.type';

/** A page of feed's admin rows with each row's open reports (contract §5.3 `openReports`), in one batch. */
export async function withOpenReports<P extends Readonly<{ id: string }>>(
  reports: Pick<FeedReportRepository, 'countOpenByPosts'>,
  type: FeedPostType,
  page: Page<P>,
): Promise<Page<AdminFeedPostItem<P>>> {
  const counts = await reports.countOpenByPosts(
    page.items.map((post) => ({ type, id: post.id })),
  );
  return {
    ...page,
    items: page.items.map((post) => ({
      post,
      openReports: counts.get(post.id) ?? 0,
    })),
  };
}
