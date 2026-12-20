import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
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

/** A vendor's own stories, newest first, in every state (GET /v1/vendor/stories). */
@Injectable()
export class ListVendorStoriesUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
  ) {}

  async execute(vendorId: string, page: PageRequest): Promise<Page<StoryView>> {
    const found = await this.stories.list(
      { vendorId, authorTypes: ['vendor'] },
      page,
    );
    return {
      items: await withLinks(found.items, this.media, this.vendors),
      nextCursor: found.nextCursor,
    };
  }
}
