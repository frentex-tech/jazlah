export const STORY_BONUS = Symbol('STORY_BONUS');

/** The loyalty bonus for a published customer story: once per story, nothing while loyalty is off. */
export interface StoryBonus {
  award(userId: string, storyId: string): Promise<void>;

  /** The bonus points given for stories since `since`. */
  pointsSince(since: Date): Promise<number>;
}
