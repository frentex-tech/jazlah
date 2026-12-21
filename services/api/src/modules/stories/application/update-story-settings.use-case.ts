import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  STORY_SETTINGS,
  type StorySettingsRepository,
} from '../domain/ports/story-settings.repository.port';
import { STORY_AUDIT } from '../domain/story-audit-actions.constants';
import type { StorySettings } from '../domain/story-settings.type';

/** An admin saves the stories rules (PUT /v1/admin/stories/settings), audited with the previous and new values; they apply to stories published from now. */
@Injectable()
export class UpdateStorySettingsUseCase {
  constructor(
    @Inject(STORY_SETTINGS) private readonly settings: StorySettingsRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    next: StorySettings,
    actorId: string,
    ip?: string,
  ): Promise<StorySettings> {
    await this.transactions.run(async () => {
      const before = await this.settings.get();
      const entityId = await this.settings.save(next);
      await this.audit.write({
        actorId,
        ...STORY_AUDIT.settingsUpdated,
        entityId,
        before: snapshot(before),
        after: snapshot(next),
        ip,
      });
    });
    return next;
  }
}

function snapshot(settings: StorySettings): Record<string, string> {
  return {
    moderation: settings.moderation,
    visibilityHours: String(settings.visibilityHours),
  };
}
