import { Injectable } from '@nestjs/common';
import {
  AwardBonusPointsUseCase,
  SumBonusPointsUseCase,
} from '@modules/loyalty';
import type { StoryBonus } from '../domain/ports/story-bonus.port';

/** `StoryBonus` on the loyalty module's bonus (`story_published`, points from the loyalty settings). */
@Injectable()
export class LoyaltyStoryBonus implements StoryBonus {
  constructor(
    private readonly bonus: AwardBonusPointsUseCase,
    private readonly sum: SumBonusPointsUseCase,
  ) {}

  award(userId: string, storyId: string): Promise<void> {
    return this.bonus.execute(userId, 'story_published', storyId);
  }

  pointsSince(since: Date): Promise<number> {
    return this.sum.execute('story_published', since);
  }
}
