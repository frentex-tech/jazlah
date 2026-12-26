import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { FeedBanState } from '../domain/feed-ban-state.type';
import { MODERATION_AUDIT } from '../domain/moderation-audit-actions.constants';
import { FEED_BANS, type FeedBans } from '../domain/ports/feed-bans.port';
import {
  MODERATION_ACTION_LOG,
  type ModerationActionLog,
} from '../domain/ports/moderation-action-log.port';
import {
  MODERATION_NOTICES,
  type ModerationNotices,
} from '../domain/ports/moderation-notices.port';

/**
 * An admin lifts a feed ban (contract §5.5): NOT_FOUND for an unknown user or one who
 * isn't a customer, FEED_BAN_UNCHANGED `{ feedBanned: false }` when not banned. Closed
 * reports stay closed; the user's posts come back to browse by themselves (feed's
 * read-time filter). The `user_unbanned` step, the audit row and `feed_unbanned`, in one
 * transaction.
 */
@Injectable()
export class UnbanFeedUserUseCase {
  constructor(
    @Inject(FEED_BANS)
    private readonly bans: Pick<FeedBans, 'lockForWrite' | 'unban'>,
    @Inject(MODERATION_ACTION_LOG)
    private readonly log: Pick<ModerationActionLog, 'append'>,
    @Inject(MODERATION_NOTICES)
    private readonly notices: Pick<ModerationNotices, 'unbanned'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    adminId: string,
    ip: string | null,
    userId: string,
  ): Promise<FeedBanState> {
    const now = this.clock.now();
    return this.transactions.run(async () => {
      const user = await this.bans.lockForWrite(userId);
      if (user === null) throw new AppError(ErrorCode.NOT_FOUND);
      if (!user.feedBanned)
        throw new AppError(ErrorCode.FEED_BAN_UNCHANGED, {
          details: { feedBanned: false },
        });
      const stored = await this.bans.unban(userId);
      const step = await this.log.append({
        kind: 'user_unbanned',
        reportId: null,
        subjectType: 'user',
        subjectId: userId,
        causedById: null,
        actorId: adminId,
        note: null,
        at: now,
      });
      await this.audit.write({
        actorId: adminId,
        action: MODERATION_AUDIT.userUnbanned.action,
        entity: MODERATION_AUDIT.userUnbanned.entity,
        entityId: userId,
        entityLabel: user.name,
        metadata: {},
        ip,
        before: { reason: user.feedBanReason },
        after: { reason: null },
      });
      await this.notices.unbanned({ actionId: step.id, userId });
      return stored;
    });
  }
}
