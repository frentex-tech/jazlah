import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { mediaKindOf } from '../domain/media-kind-of';
import { STORY_LINKS, type StoryLinks } from '../domain/ports/story-links.port';
import { STORY_MEDIA, type StoryMedia } from '../domain/ports/story-media.port';
import {
  STORY_SETTINGS,
  type StorySettingsRepository,
} from '../domain/ports/story-settings.repository.port';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import {
  STORY_VENDORS,
  type StoryVendors,
} from '../domain/ports/story-vendors.port';
import { publicationOf } from '../domain/publication-of';
import type { StoryView } from '../domain/story-view.type';
import { assertStoryLink } from './assert-story-link';
import type { CreateOfferStoryInput } from './create-offer-story-input.type';
import { findStoryMedia } from './find-story-media';
import { withLinks } from './with-links';

/**
 * A vendor posts a story about its offers (POST /v1/vendor/stories, FR-STR-02), under the
 * store's name: pending under pre-moderation, published at once under post-moderation.
 * MEDIA_NOT_FOUND / MEDIA_NOT_READY as for customers; STORY_MEDIA_IN_USE when the file
 * backs one of its pending or showing stories; a link only to its own published
 * product or its own store (VALIDATION_FAILED `link.id` `notFound`). The route needs
 * `features.vendorStories`.
 */
@Injectable()
export class CreateVendorStoryUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
    @Inject(STORY_LINKS) private readonly links: StoryLinks,
    @Inject(STORY_SETTINGS) private readonly settings: StorySettingsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    vendorId: string,
    input: CreateOfferStoryInput,
  ): Promise<StoryView> {
    const file = await findStoryMedia(this.media, input.mediaId, input.userId);
    await assertStoryLink(input.link, this.links, this.vendors, vendorId);
    const now = this.clock.now();
    // shortcut: check then insert, so two posts at the same instant could both pass; a unique index would need a migration.
    if (await this.stories.hasActiveVendorStoryOn(file.id, now)) {
      throw new AppError(ErrorCode.STORY_MEDIA_IN_USE, {
        details: { mediaId: file.id },
      });
    }
    const card = (await this.vendors.cardsOf([vendorId])).get(vendorId);
    if (card === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    const story = await this.stories.create({
      authorType: 'vendor',
      userId: input.userId,
      orderId: null,
      orderNumber: null,
      vendorId,
      mediaId: file.id,
      mediaKind: mediaKindOf(file.contentType),
      mediaDurationMs: file.durationMs,
      authorName: card.name.ar,
      caption: input.caption,
      link: input.link,
      reviewedBy: null,
      reviewedAt: null,
      ...publicationOf(await this.settings.get(), now),
    });
    const [view] = await withLinks([story], this.media, this.vendors);
    return view ?? { story, mediaUrl: null, vendor: null };
  }
}
