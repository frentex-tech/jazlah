import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertStoryPublished } from '../domain/assert-story-published';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import { STORY_AUDIT } from '../domain/story-audit-actions.constants';
import type { StoryView } from '../domain/story-view.type';
import { GetStoryUseCase } from './get-story.use-case';

/**
 * An admin hides an approved story (POST /v1/admin/stories/{id}/hide), live or expired,
 * with a reason its author sees: it leaves the feed at once. Under the story's row lock,
 * audited. NOT_FOUND; STORY_NOT_PUBLISHED unless approved.
 */
@Injectable()
export class HideStoryUseCase {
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
      assertStoryPublished(story);
      await this.stories.review(id, {
        status: 'hidden',
        rejectionReason: reason,
        reviewedBy: actorId,
        reviewedAt: this.clock.now(),
      });
      await this.audit.write({
        actorId,
        ...STORY_AUDIT.hidden,
        entityId: id,
        entityLabel: story.authorName,
        before: { status: story.status },
        after: { status: 'hidden', reason },
        ip,
      });
    });
    return this.getStory.execute(id);
  }
}
