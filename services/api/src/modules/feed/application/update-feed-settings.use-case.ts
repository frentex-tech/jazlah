import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FEED_AUDIT_ACTIONS } from '../domain/feed-audit-actions.constants';
import type { FeedSettings } from '../domain/feed-settings.type';
import {
  FEED_SETTINGS,
  type FeedSettingsRepository,
} from '../domain/ports/feed-settings.repository.port';
import { feedSettingsAuditSnapshot } from './feed-settings-audit-snapshot';

/**
 * An admin replaces the feed rules whole (feed.md §6; the ranges are the DTO's), audited
 * with before and after. VALIDATION_FAILED `lessThanListingHours` on `expiringSoonHours`
 * unless it is under `listingDays × 24`. Existing `expiresAt` values stay.
 */
@Injectable()
export class UpdateFeedSettingsUseCase {
  constructor(
    @Inject(FEED_SETTINGS)
    private readonly settings: FeedSettingsRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    actorId: string,
    ip: string | null,
    next: FeedSettings,
  ): Promise<FeedSettings> {
    if (next.expiringSoonHours >= next.listingDays * 24)
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [
          { field: 'expiringSoonHours', constraints: ['lessThanListingHours'] },
        ],
      });
    return await this.transactions.run(async () => {
      const before = await this.settings.get();
      const id = await this.settings.replace(next);
      await this.audit.write({
        actorId,
        ip,
        action: FEED_AUDIT_ACTIONS.settingsUpdated,
        entity: 'feed_settings',
        entityId: id,
        before: feedSettingsAuditSnapshot(before),
        after: feedSettingsAuditSnapshot(next),
      });
      return next;
    });
  }
}
