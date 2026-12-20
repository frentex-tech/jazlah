import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { groupStories } from '../domain/group-stories';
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
import { liveAuthorTypes } from './live-author-types';
import type { StoryGroupView } from './story-group-view.type';
import { withLinks } from './with-links';

/** shortcut: the newest live stories only; page the groups if a day ever holds more. */
const LIVE_LIMIT = 500;

/**
 * The stories bar (GET /v1/public/stories/groups): live stories by author, Jazlah first,
 * then authors by their newest story; vendors' and Jazlah's only while `vendorStories` is on.
 */
@Injectable()
export class ListStoryGroupsUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
    @Inject(STORY_FEATURE) private readonly feature: StoryFeature,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<StoryGroupView[]> {
    const live = await this.stories.live(
      this.clock.now(),
      await liveAuthorTypes(this.feature),
      LIVE_LIMIT,
    );
    const views = new Map(
      (await withLinks(live, this.media, this.vendors)).map((view) => [
        view.story.id,
        view,
      ]),
    );
    return groupStories(live).map((group) => ({
      key: group.key,
      authorType: group.authorType,
      stories: group.stories.flatMap((story) => {
        const view = views.get(story.id);
        return view === undefined ? [] : [view];
      }),
    }));
  }
}
