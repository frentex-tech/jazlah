import type { FeedPostRef } from './feed-post-ref.type';
import type { ReportReason } from './report-reason.type';
import type { ReportStatus } from './report-status.type';
import type { ReportTargetType } from './report-target-type.type';

/**
 * A customer's report (table `feed_reports`, contract §8). `reportedUserId` and the
 * `context` snapshot (the target post, or a conversation's post) are fixed when it is made
 * (§4); `closedAt` is set exactly when the status is closed.
 */
export type FeedReport = Readonly<{
  id: string;
  number: number;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reportedUserId: string;
  reason: ReportReason;
  note: string | null;
  status: ReportStatus;
  context: FeedPostRef;
  contextTitle: string;
  closedAt: Date | null;
  createdAt: Date;
}>;
