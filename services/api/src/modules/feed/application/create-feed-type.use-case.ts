import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { AdminFeedType } from '../domain/admin-feed-type.type';
import { FEED_AUDIT_ACTIONS } from '../domain/feed-audit-actions.constants';
import type { NewFeedType } from '../domain/new-feed-type.type';
import {
  FEED_TYPES,
  type FeedTypesRepository,
} from '../domain/ports/feed-types.repository.port';
import { feedTypeAuditSnapshot } from './feed-type-audit-snapshot';

/** An admin adds a visible feed type (feed.md §4.7), audited; FEED_TYPE_CODE_TAKEN when the code exists. */
@Injectable()
export class CreateFeedTypeUseCase {
  constructor(
    @Inject(FEED_TYPES)
    private readonly types: Pick<FeedTypesRepository, 'create'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  execute(
    actorId: string,
    ip: string | null,
    type: NewFeedType,
  ): Promise<AdminFeedType> {
    return this.transactions.run(async () => {
      const created = await this.types.create(type);
      if (created === null) throw new AppError(ErrorCode.FEED_TYPE_CODE_TAKEN);
      await this.audit.write({
        actorId,
        ip,
        action: FEED_AUDIT_ACTIONS.typeCreated,
        entity: 'feed_type',
        entityId: created.id,
        entityLabel: created.name.ar,
        before: null,
        after: feedTypeAuditSnapshot(created),
      });
      return { ...created, activeListingsCount: 0 };
    });
  }
}
