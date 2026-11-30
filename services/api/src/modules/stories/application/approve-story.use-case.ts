import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertStoryPending } from '../domain/assert-story-pending';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import { STORY_AUDIT } from '../domain/story-audit-actions.constants';
import type { StoryView } from '../domain/story-view.type';
import { GetStoryUseCase } from './get-story.use-case';

/**
 * An admin approves a pending story (POST /v1/admin/stories/{id}/approve): it shows in
 * the public feed from now. Under the story's row lock, audited. NOT_FOUND;
 * STORY_ALREADY_REVIEWED.
 */
@Injectable()
export class ApproveStoryUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(GetStoryUseCase)
    private readonly getStory: Pick<GetStoryUseCase, 'execute'>,
  ) {}

  async execute(id: string, actorId: string): Promise<StoryView> {
    await this.transactions.run(async () => {
      assertStoryPending(await this.stories.lockById(id));
      await this.stories.review(id, {
        status: 'approved',
        rejectionReason: null,
        reviewedBy: actorId,
        reviewedAt: this.clock.now(),
      });
      await this.audit.write({
        actorId,
        ...STORY_AUDIT.approved,
        entityId: id,
      });
    });
    return this.getStory.execute(id);
  }
}
