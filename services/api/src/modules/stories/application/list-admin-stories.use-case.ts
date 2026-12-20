import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { ADMIN_STORY_FILTERS } from '../domain/admin-story-filters.constants';
import { STORY_MEDIA, type StoryMedia } from '../domain/ports/story-media.port';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import {
  STORY_VENDORS,
  type StoryVendors,
} from '../domain/ports/story-vendors.port';
import type { StoryListFilter } from '../domain/story-list-filter.type';
import type { StoryView } from '../domain/story-view.type';
import { withLinks } from './with-links';

/** One page of stories for admins, newest first, in one status (or all) and of some kinds of author (or all): the review queue is `pending` (GET /v1/admin/stories). */
@Injectable()
export class ListAdminStoriesUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    filter: Pick<StoryListFilter, 'authorTypes'> & {
      status?: (typeof ADMIN_STORY_FILTERS)[number];
    },
    page: PageRequest,
  ): Promise<Page<StoryView>> {
    const { status, authorTypes } = filter;
    const now = this.clock.now();
    const found = await this.stories.list(
      status === 'approved'
        ? { authorTypes, liveAt: now }
        : status === 'expired'
          ? { authorTypes, expiredAt: now }
          : { authorTypes, status },
      page,
    );
    return {
      items: await withLinks(found.items, this.media, this.vendors),
      nextCursor: found.nextCursor,
    };
  }
}
