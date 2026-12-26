import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { checkDecisionReason } from '../domain/check-decision-reason';
import type { FeedPost } from '../domain/feed-post.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import type { PostRemovalReason } from '../domain/post-removal-reason.type';
import { FEED_POSTS, type FeedPosts } from '../domain/ports/feed-posts.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import {
  MODERATION_ACTION_LOG,
  type ModerationActionLog,
} from '../domain/ports/moderation-action-log.port';
import {
  MODERATION_NOTICES,
  type ModerationNotices,
} from '../domain/ports/moderation-notices.port';
import { toModerationNote } from '../domain/to-moderation-note';
import { removeLockedFeedPost } from './remove-locked-feed-post';

/**
 * An admin removes a listing or buy request (contract §5.3) with a reason (§3.5): it leaves
 * browse at once, the owner gets `feed_listing_removed`, and every open report about it
 * closes by cascade, in one transaction. NOT_FOUND for none or a `deleted` one;
 * LISTING_ACTION_NOT_ALLOWED when already removed. Answers the post as stored; the
 * controller answers the admin detail.
 */
@Injectable()
export class RemoveFeedPostUseCase {
  constructor(
    @Inject(FEED_POSTS)
    private readonly posts: Pick<FeedPosts, 'lockForWrite' | 'remove'>,
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'closeOpenAbout'>,
    @Inject(MODERATION_ACTION_LOG)
    private readonly log: Pick<ModerationActionLog, 'append'>,
    @Inject(MODERATION_NOTICES)
    private readonly notices: Pick<ModerationNotices, 'postRemoved'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    adminId: string,
    ip: string | null,
    ref: FeedPostRef,
    reason: Readonly<{ reasonCode: PostRemovalReason; note: string | null }>,
  ): Promise<FeedPost> {
    const details = checkDecisionReason(reason);
    if (details.length > 0)
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    const now = this.clock.now();
    const { posts, reports, log, notices, audit } = this;
    return this.transactions.run(async () => {
      const post = await posts.lockForWrite(ref);
      if (post === null || post.status === 'deleted')
        throw new AppError(ErrorCode.NOT_FOUND);
      return removeLockedFeedPost(
        { posts, reports, log, notices, audit },
        post,
        {
          reasonCode: reason.reasonCode,
          note: toModerationNote(reason.note),
          actorId: adminId,
          ip,
          report: null,
          at: now,
        },
      );
    });
  }
}
