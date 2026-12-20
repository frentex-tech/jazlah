import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { STORY_BONUS, type StoryBonus } from '../domain/ports/story-bonus.port';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import type { StoryStats } from '../domain/story-stats.type';

const STATS_DAYS = 30;

/** The review header (GET /v1/admin/stories/counts): stories by state, published this Riyadh week (from Sunday), and the last 30 days' average review time and points. */
@Injectable()
export class CountStoriesUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_BONUS) private readonly bonus: StoryBonus,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<StoryStats> {
    const now = this.clock.now();
    const today = RiyadhCalendar.dateOf(now);
    const weekStart = RiyadhCalendar.startOf(
      RiyadhCalendar.addDays(today, -RiyadhCalendar.dayOfWeek(today)),
    );
    const since = new Date(now.getTime() - STATS_DAYS * 86_400_000);
    const [counts, publishedThisWeek, avgReviewMinutes, pointsAwarded] =
      await Promise.all([
        this.stories.counts(now),
        this.stories.publishedSince(weekStart),
        this.stories.averageReviewMinutesSince(since),
        this.bonus.pointsSince(since),
      ]);
    return {
      ...counts,
      publishedThisWeek,
      avgReviewMinutes:
        avgReviewMinutes === null ? null : Math.round(avgReviewMinutes),
      pointsAwarded,
    };
  }
}
