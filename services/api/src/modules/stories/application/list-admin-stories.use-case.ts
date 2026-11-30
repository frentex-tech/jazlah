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
import type { StoryStatus } from '../domain/story-status.type';
import type { StoryView } from '../domain/story-view.type';
import { withLinks } from './with-links';

/** One page of stories for admins, newest first, in one status or all: the review queue is `pending` (GET /v1/admin/stories). */
@Injectable()
export class ListAdminStoriesUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
  ) {}

  async execute(
    status: StoryStatus | undefined,
    page: PageRequest,
  ): Promise<Page<StoryView>> {
    const found = await this.stories.list({ status }, page);
    return {
      items: await withLinks(found.items, this.media, this.vendors),
      nextCursor: found.nextCursor,
    };
  }
}
