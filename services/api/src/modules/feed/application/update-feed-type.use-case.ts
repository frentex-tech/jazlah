import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { AdminFeedType } from '../domain/admin-feed-type.type';
import { FEED_AUDIT_ACTIONS } from '../domain/feed-audit-actions.constants';
import type { FeedTypeChanges } from '../domain/feed-type-changes.type';
import {
  FEED_TYPES,
  type FeedTypesRepository,
} from '../domain/ports/feed-types.repository.port';
import { feedTypeAuditSnapshot } from './feed-type-audit-snapshot';

/**
 * An admin renames, reorders, hides or shows a feed type (feed.md §3.1, §4.7), audited
 * with before and after; NOT_FOUND for an unknown id. Hiding keeps its listings,
 * requests and applications as they are.
 */
@Injectable()
export class UpdateFeedTypeUseCase {
  constructor(
    @Inject(FEED_TYPES)
    private readonly types: Pick<
      FeedTypesRepository,
      'lockForWrite' | 'update' | 'findForAdmin'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(
    actorId: string,
    ip: string | null,
    id: string,
    changes: FeedTypeChanges,
  ): Promise<AdminFeedType> {
    return this.transactions.run(async () => {
      const before = await this.types.lockForWrite(id);
      if (before === null) throw new AppError(ErrorCode.NOT_FOUND);
      await this.types.update(id, changes);
      const after = await this.types.findForAdmin(id, this.clock.now());
      if (after === null) throw new AppError(ErrorCode.NOT_FOUND);
      await this.audit.write({
        actorId,
        ip,
        action: FEED_AUDIT_ACTIONS.typeUpdated,
        entity: 'feed_type',
        entityId: id,
        entityLabel: after.name.ar,
        before: feedTypeAuditSnapshot(before),
        after: feedTypeAuditSnapshot(after),
      });
      return after;
    });
  }
}
