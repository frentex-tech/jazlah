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
 * An admin rejects a pending story with a reason the customer sees (POST
 * /v1/admin/stories/{id}/reject): it never shows in the feed. Under the story's row
 * lock, audited. NOT_FOUND; STORY_ALREADY_REVIEWED.
 */
@Injectable()
export class RejectStoryUseCase {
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

  async execute(
    id: string,
    reason: string,
    actorId: string,
    ip: string | null,
  ): Promise<StoryView> {
    await this.transactions.run(async () => {
      const story = await this.stories.lockById(id);
      assertStoryPending(story);
      await this.stories.review(id, {
        status: 'rejected',
        rejectionReason: reason,
        reviewedBy: actorId,
        reviewedAt: this.clock.now(),
      });
      await this.audit.write({
        actorId,
        ...STORY_AUDIT.rejected,
        entityId: id,
        entityLabel: story.authorName,
        before: { status: story.status },
        after: { status: 'rejected', reason },
        ip,
      });
    });
    return this.getStory.execute(id);
  }
}
