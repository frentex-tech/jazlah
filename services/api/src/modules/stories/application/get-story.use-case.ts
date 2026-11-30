import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { STORY_MEDIA, type StoryMedia } from '../domain/ports/story-media.port';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import {
  STORY_VENDORS,
  type StoryVendors,
} from '../domain/ports/story-vendors.port';
import type { StoryView } from '../domain/story-view.type';
import { withLinks } from './with-links';

/** One story with its links, for the review routes' answers; NOT_FOUND for none. Reads only. */
@Injectable()
export class GetStoryUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
  ) {}

  async execute(id: string): Promise<StoryView> {
    const story = await this.stories.findById(id);
    const [view] =
      story === null ? [] : await withLinks([story], this.media, this.vendors);
    if (view === undefined) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return view;
  }
}
