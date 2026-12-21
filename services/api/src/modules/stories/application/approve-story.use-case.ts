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
import { STORY_BONUS, type StoryBonus } from '../domain/ports/story-bonus.port';
import {
  STORY_SETTINGS,
  type StorySettingsRepository,
} from '../domain/ports/story-settings.repository.port';
import { publishedAt as publishedAtOf } from '../domain/publication-of';

/**
 * An admin approves a pending story (POST /v1/admin/stories/{id}/approve): it shows in
 * the public feed from now for the visibility hours, and a customer's earns the
 * `story_published` bonus. Under the story's row lock, audited. NOT_FOUND;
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
    @Inject(STORY_SETTINGS) private readonly settings: StorySettingsRepository,
    @Inject(STORY_BONUS) private readonly bonus: StoryBonus,
  ) {}

  async execute(
    id: string,
    actorId: string,
    ip: string | null,
  ): Promise<StoryView> {
    await this.transactions.run(async () => {
      const story = await this.stories.lockById(id);
      assertStoryPending(story);
      const now = this.clock.now();
      const { publishedAt, expiresAt } = publishedAtOf(
        await this.settings.get(),
        now,
      );
      await this.stories.review(id, {
        status: 'approved',
        rejectionReason: null,
        reviewedBy: actorId,
        reviewedAt: now,
        publishedAt,
        expiresAt,
      });
      if (story.authorType === 'customer') {
        await this.bonus.award(story.userId, story.id);
      }
      await this.audit.write({
        actorId,
        ...STORY_AUDIT.approved,
        entityId: id,
        entityLabel: story.authorName,
        before: { status: story.status },
        after: { status: 'approved' },
        ip,
      });
    });
    return this.getStory.execute(id);
  }
}
