export const STORY_FEATURE = Symbol('STORY_FEATURE');

/** Whether vendors' and Jazlah's stories are on (`features.vendorStories`). */
export interface StoryFeature {
  offerStoriesEnabled(): Promise<boolean>;
}
