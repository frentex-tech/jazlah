import type { StoryFeature } from '../ports/story-feature.port';

/** StoryFeature with a switch (unit tests only). */
export class FixedStoryFeature implements StoryFeature {
  enabled = false;

  offerStoriesEnabled(): Promise<boolean> {
    return Promise.resolve(this.enabled);
  }
}
