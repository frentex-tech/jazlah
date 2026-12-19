import { Inject, Injectable } from '@nestjs/common';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import type { StoryStatus } from '../domain/story-status.type';

/** How many stories are in each state (GET /v1/admin/stories/counts): the review tabs. */
@Injectable()
export class CountStoriesUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
  ) {}

  execute(): Promise<Record<StoryStatus, number>> {
    return this.stories.counts();
  }
}
