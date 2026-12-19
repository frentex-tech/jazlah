import { Injectable } from '@nestjs/common';
import { AwardBonusPointsUseCase } from '@modules/loyalty';
import type { StoryBonus } from '../domain/ports/story-bonus.port';

/** `StoryBonus` on the loyalty module's bonus (`story_published`, points from the loyalty settings). */
@Injectable()
export class LoyaltyStoryBonus implements StoryBonus {
  constructor(private readonly bonus: AwardBonusPointsUseCase) {}

  award(userId: string, storyId: string): Promise<void> {
    return this.bonus.execute(userId, 'story_published', storyId);
  }
}
