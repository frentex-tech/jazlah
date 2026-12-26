import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { FeedBanState } from '../domain/feed-ban-state.type';
import { MODERATION_NOTE_MAX_LENGTH } from '../domain/moderation-note-max-length.constants';
import { FEED_BANS, type FeedBans } from '../domain/ports/feed-bans.port';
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
import { banLockedFeedUser } from './ban-locked-feed-user';

/**
 * An admin bans a customer from the feed without a report (contract §5.5): the reason
 * (1–500 characters, trimmed) is what the user is told. NOT_FOUND for an unknown user or
 * one who isn't a customer, FEED_BAN_UNCHANGED when already banned. The cascade closes
 * every open report against them, in one transaction.
 */
@Injectable()
export class BanFeedUserUseCase {
  constructor(
    @Inject(FEED_BANS)
    private readonly bans: Pick<FeedBans, 'lockForWrite' | 'ban'>,
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'closeOpenAgainst'>,
    @Inject(MODERATION_ACTION_LOG)
    private readonly log: Pick<ModerationActionLog, 'append'>,
    @Inject(MODERATION_NOTICES)
    private readonly notices: Pick<ModerationNotices, 'banned'>,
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
    reasonText: string,
  ): Promise<FeedBanState> {
    const reason = toModerationNote(reasonText);
    if (reason === null || reason.length > MODERATION_NOTE_MAX_LENGTH)
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [
          {
            field: 'reason',
            constraints: [reason === null ? 'isNotEmpty' : 'maxLength'],
          },
        ],
      });
    const now = this.clock.now();
    const { bans, reports, log, notices, audit } = this;
    return this.transactions.run(async () => {
      const user = await bans.lockForWrite(userId);
      if (user === null) throw new AppError(ErrorCode.NOT_FOUND);
      return banLockedFeedUser({ bans, reports, log, notices, audit }, user, {
        reason,
        actorId: adminId,
        ip,
        report: null,
        at: now,
      });
    });
  }
}
