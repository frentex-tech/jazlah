import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { firstNameOf } from '../domain/first-name-of';
import { mediaKindOf } from '../domain/media-kind-of';
import { STORY_MEDIA, type StoryMedia } from '../domain/ports/story-media.port';
import {
  STORY_ORDERS,
  type StoryOrders,
} from '../domain/ports/story-orders.port';
import {
  STORY_REPOSITORY,
  type StoryRepository,
} from '../domain/ports/story.repository.port';
import {
  STORY_VENDORS,
  type StoryVendors,
} from '../domain/ports/story-vendors.port';
import { STORY_MEDIA_PURPOSE } from '../domain/story-media-purpose.constants';
import { STORY_ORDER_STATUSES } from '../domain/story-order-statuses.constants';
import type { StoryView } from '../domain/story-view.type';
import type { CreateStoryInput } from './create-story-input.type';
import { withLinks } from './with-links';

/**
 * A customer posts a story for an order (POST /v1/customer/stories), pending review.
 * NOT_FOUND for an order not theirs; STORY_ORDER_NOT_DELIVERED before it was delivered
 * or collected; MEDIA_NOT_FOUND for a file that is not their `stories.media` upload,
 * MEDIA_NOT_READY before it is confirmed; STORY_ALREADY_EXISTS for a second story of
 * the order (also when two race: the unique constraint).
 */
@Injectable()
export class CreateStoryUseCase {
  constructor(
    @Inject(STORY_REPOSITORY) private readonly stories: StoryRepository,
    @Inject(STORY_ORDERS) private readonly orders: StoryOrders,
    @Inject(STORY_MEDIA) private readonly media: StoryMedia,
    @Inject(STORY_VENDORS) private readonly vendors: StoryVendors,
  ) {}

  async execute(input: CreateStoryInput): Promise<StoryView> {
    const order = await this.orders.findOfCustomer(input.userId, input.orderId);
    if (!STORY_ORDER_STATUSES.includes(order.status)) {
      throw new AppError(ErrorCode.STORY_ORDER_NOT_DELIVERED, {
        details: { status: order.status },
      });
    }
    const file = await this.media.findFile(input.mediaId);
    if (
      file === null ||
      file.ownerId !== input.userId ||
      file.purpose !== STORY_MEDIA_PURPOSE
    ) {
      throw new AppError(ErrorCode.MEDIA_NOT_FOUND, {
        details: { mediaId: input.mediaId },
      });
    }
    if (!file.isReady) {
      throw new AppError(ErrorCode.MEDIA_NOT_READY, {
        details: { mediaId: input.mediaId },
      });
    }
    if ((await this.stories.findByOrder(order.id)) !== null) {
      throw new AppError(ErrorCode.STORY_ALREADY_EXISTS);
    }
    const story = await this.stories.create({
      userId: input.userId,
      orderId: order.id,
      orderNumber: order.number,
      vendorId: order.vendorId,
      mediaId: file.id,
      mediaKind: mediaKindOf(file.contentType),
      authorName: firstNameOf(order.customerName),
      caption: input.caption,
    });
    const [view] = await withLinks([story], this.media, this.vendors);
    return view ?? { story, mediaUrl: null, vendor: null };
  }
}
