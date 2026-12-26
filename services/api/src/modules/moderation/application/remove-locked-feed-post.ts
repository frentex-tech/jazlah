import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { assertPostAction } from '../domain/assert-post-action';
import { formatReportNumber } from '../domain/format-report-number';
import type { FeedPost } from '../domain/feed-post.type';
import type { FeedReport } from '../domain/feed-report.type';
import { POST_AUDIT } from '../domain/post-audit-actions.constants';
import type { PostRemovalReason } from '../domain/post-removal-reason.type';
import type { FeedPosts } from '../domain/ports/feed-posts.port';
import type { FeedReportRepository } from '../domain/ports/feed-report.repository.port';
import type { ModerationActionLog } from '../domain/ports/moderation-action-log.port';
import type { ModerationNotices } from '../domain/ports/moderation-notices.port';
import { closeByCascade } from './close-by-cascade';

/**
 * Removes a post the caller has locked (contract §5.3, from §5.3 or a report's
 * `remove_content`): LISTING_ACTION_NOT_ALLOWED when it is already `removed` (or
 * `deleted`); then the `post_removed` step, the audit row (`reportId` when from a report),
 * `feed_listing_removed` to the owner, and the cascade over every other open report about
 * the post against its owner. In the caller's transaction.
 */
export async function removeLockedFeedPost(
  sources: Readonly<{
    posts: Pick<FeedPosts, 'remove'>;
    reports: Pick<FeedReportRepository, 'closeOpenAbout'>;
    log: Pick<ModerationActionLog, 'append'>;
    audit: Pick<AuditLogWriter, 'write'>;
    notices: Pick<ModerationNotices, 'postRemoved'>;
  }>,
  post: FeedPost,
  removal: Readonly<{
    reasonCode: PostRemovalReason;
    note: string | null;
    actorId: string;
    ip: string | null;
    report: FeedReport | null;
    at: Date;
  }>,
): Promise<FeedPost> {
  assertPostAction(post.status, 'remove');
  const { reasonCode, note, actorId, ip, report, at } = removal;
  const stored = await sources.posts.remove(post, {
    reasonCode,
    note,
    actorId,
    at,
  });
  const step = await sources.log.append({
    kind: 'post_removed',
    reportId: report?.id ?? null,
    subjectType: post.type,
    subjectId: post.id,
    causedById: null,
    actorId,
    note,
    at,
  });
  const audit = POST_AUDIT[post.type].removed;
  await sources.audit.write({
    actorId,
    action: audit.action,
    entity: audit.entity,
    entityId: post.id,
    entityLabel: post.title,
    metadata: {
      reason: reasonCode,
      ...(report === null ? {} : { reportId: report.id }),
      from: post.status,
      to: stored.status,
    },
    ip,
    before: { status: post.status },
    after: {
      status: stored.status,
      reason: reasonCode,
      note,
      ...(report === null
        ? {}
        : { reportNumber: formatReportNumber(report.number) }),
    },
  });
  await sources.notices.postRemoved({ actionId: step.id, post: stored });
  const closed = await sources.reports.closeOpenAbout(
    post,
    post.ownerId,
    report?.id ?? null,
    at,
  );
  await closeByCascade(
    sources.log,
    closed,
    { step, kind: 'remove', report },
    at,
  );
  return stored;
}
