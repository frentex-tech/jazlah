import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';

/**
 * Counts one view of a live story (POST /v1/public/stories/{id}/views). NOT_FOUND for a
 * story that is not live. shortcut: every open counts (no per-viewer dedupe); add a views
 * table if unique viewers are ever needed.
 */
@Injectable()
export class RecordStoryViewUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<void> {
    if (!(await this.stories.addView(id, this.clock.now())))
      throw new AppError(ErrorCode.NOT_FOUND);
  }
}
