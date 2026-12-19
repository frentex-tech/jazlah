import type { StoryBonus } from '../ports/story-bonus.port';

/** StoryBonus that records each award (unit tests only). */
export class RecordedStoryBonus implements StoryBonus {
  awarded: { userId: string; storyId: string }[] = [];

  award(userId: string, storyId: string): Promise<void> {
    this.awarded.push({ userId, storyId });
    return Promise.resolve();
  }

  /** 50 points per award, whenever it was. */
  pointsSince(): Promise<number> {
    return Promise.resolve(this.awarded.length * 50);
  }
}
