import { Inject, Injectable } from '@nestjs/common';
import {
  STORY_SETTINGS,
  type StorySettingsRepository,
} from '../domain/ports/story-settings.repository.port';
import type { StorySettings } from '../domain/story-settings.type';

/** The stories rules (GET /v1/public/stories/settings and /v1/admin/stories/settings). */
@Injectable()
export class GetStorySettingsUseCase {
  constructor(
    @Inject(STORY_SETTINGS) private readonly settings: StorySettingsRepository,
  ) {}

  execute(): Promise<StorySettings> {
    return this.settings.get();
  }
}
