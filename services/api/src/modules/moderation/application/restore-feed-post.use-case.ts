import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertPostAction } from '../domain/assert-post-action';
import type { FeedPost } from '../domain/feed-post.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import { POST_AUDIT } from '../domain/post-audit-actions.constants';
import { FEED_POSTS, type FeedPosts } from '../domain/ports/feed-posts.port';
import {
  MODERATION_ACTION_LOG,
  type ModerationActionLog,
} from '../domain/ports/moderation-action-log.port';
import {
  MODERATION_NOTICES,
  type ModerationNotices,
} from '../domain/ports/moderation-notices.port';

/**
 * An admin restores a removed listing or buy request (contract §5.3): back to `active` /
 * `open` while `expiresAt` is ahead, else `expired`; closed reports stay closed. The
 * `post_restored` step, the audit row and `feed_listing_restored`, in one transaction.
 * NOT_FOUND for none or a `deleted` one; LISTING_ACTION_NOT_ALLOWED when not removed.
 * Answers the post as stored; the controller answers the admin detail.
 */
@Injectable()
export class RestoreFeedPostUseCase {
  constructor(
    @Inject(FEED_POSTS)
    private readonly posts: Pick<FeedPosts, 'lockForWrite' | 'restore'>,
    @Inject(MODERATION_ACTION_LOG)
    private readonly log: Pick<ModerationActionLog, 'append'>,
    @Inject(MODERATION_NOTICES)
    private readonly notices: Pick<ModerationNotices, 'postRestored'>,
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
  ): Promise<FeedPost> {
    const now = this.clock.now();
    return this.transactions.run(async () => {
      const post = await this.posts.lockForWrite(ref);
      if (post === null || post.status === 'deleted')
        throw new AppError(ErrorCode.NOT_FOUND);
      assertPostAction(post.status, 'restore');
      const stored = await this.posts.restore(ref, now);
      const step = await this.log.append({
        kind: 'post_restored',
        reportId: null,
        subjectType: post.type,
        subjectId: post.id,
        causedById: null,
        actorId: adminId,
        note: null,
        at: now,
      });
      const audit = POST_AUDIT[post.type].restored;
      await this.audit.write({
        actorId: adminId,
        action: audit.action,
        entity: audit.entity,
        entityId: post.id,
        entityLabel: post.title,
        metadata: { from: post.status, to: stored.status },
        ip,
        before: { status: post.status },
        after: { status: stored.status },
      });
      await this.notices.postRestored({ actionId: step.id, post: stored });
      return stored;
    });
  }
}
