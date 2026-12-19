import { Injectable } from '@nestjs/common';
import { FeatureFlagsService } from '@modules/settings';
import type { StoryFeature } from '../domain/ports/story-feature.port';

/** `StoryFeature` on the feature flags (`vendorStories`), read on every call. */
@Injectable()
export class SettingsStoryFeature implements StoryFeature {
  constructor(private readonly flags: FeatureFlagsService) {}

  offerStoriesEnabled(): Promise<boolean> {
    return this.flags.isEnabled('vendorStories');
  }
}
