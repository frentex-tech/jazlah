import type { FeedReport } from '../domain/feed-report.type';
import type { PostAction } from '../domain/post-action.type';

/** A listing's or buy request's admin detail (contract §5.3): its newest 20 reports and what may be done now. */
export type AdminFeedPostView<P> = Readonly<{
  post: P;
  openReports: number;
  reports: readonly FeedReport[];
  allowedActions: readonly PostAction[];
}>;
