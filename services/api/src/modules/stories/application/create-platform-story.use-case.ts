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
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { publicationOf } from '../domain/publication-of';
import { STORY_AUDIT } from '../domain/story-audit-actions.constants';
import type { StoryView } from '../domain/story-view.type';
import { assertStoryLink } from './assert-story-link';
import type { CreateOfferStoryInput } from './create-offer-story-input.type';
import { findStoryMedia } from './find-story-media';
import { withLinks } from './with-links';

/**
 * An admin posts Jazlah's own story (POST /v1/admin/stories, FR-STR-02): published at
 * once (an admin posted it), under Jazlah's store, audited. A link to any published
 * product or store. SERVICE_UNAVAILABLE before Jazlah's store exists
 * (`pnpm vendor:create-platform`). The route needs `features.vendorStories`.
 */
@Injectable()
export class CreatePlatformStoryUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
    @Inject(STORY_LINKS) private readonly links: StoryLinks,
    @Inject(STORY_SETTINGS) private readonly settings: StorySettingsRepository,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: CreateOfferStoryInput): Promise<StoryView> {
    const file = await findStoryMedia(this.media, input.mediaId, input.userId);
    await assertStoryLink(input.link, this.links, this.vendors, null);
    const vendorId = await this.vendors.platformVendorId();
    const card =
      vendorId === null
        ? undefined
        : (await this.vendors.cardsOf([vendorId])).get(vendorId);
    if (vendorId === null || card === undefined)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    const now = this.clock.now();
    const story = await this.stories.create({
      authorType: 'platform',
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
      reviewedBy: input.userId,
      reviewedAt: now,
      ...publicationOf(await this.settings.get(), now, true),
    });
    await this.audit.write({
      actorId: input.userId,
      ...STORY_AUDIT.posted,
      entityId: story.id,
    });
    const [view] = await withLinks([story], this.media, this.vendors);
    return view ?? { story, mediaUrl: null, vendor: null };
  }
}
