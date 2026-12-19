import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  STORY_FEATURE,
  type StoryFeature,
} from '../domain/ports/story-feature.port';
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
import { liveAuthorTypes } from './live-author-types';
import { withLinks } from './with-links';

/**
 * One page of the public feed (GET /v1/public/stories), newest first: live stories only
 * (approved, not expired; rejected and hidden never), vendors' and Jazlah's only while
 * `vendorStories` is on.
 */
@Injectable()
export class ListPublicStoriesUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
    @Inject(STORY_FEATURE) private readonly feature: StoryFeature,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(page: PageRequest): Promise<Page<StoryView>> {
    const found = await this.stories.list(
      {
        liveAt: this.clock.now(),
        authorTypes: await liveAuthorTypes(this.feature),
      },
      page,
    );
    return {
      items: await withLinks(found.items, this.media, this.vendors),
      nextCursor: found.nextCursor,
    };
  }
}
