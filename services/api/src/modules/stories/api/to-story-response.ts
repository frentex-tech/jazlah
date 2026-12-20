import type { StoryView } from '../domain/story-view.type';
import type { StoryResponseDto } from './dto/story-response.dto';
import { toPublicStoryResponse } from './to-public-story-response';

/** A story with its review, for its customer and admins. */
export function toStoryResponse(view: StoryView): StoryResponseDto {
  const { story } = view;
  return {
    ...toPublicStoryResponse(view),
    status: story.status,
    // Wall time, as the feed's own expiry: a mapper has no clock.
    isExpired:
      story.status === 'approved' &&
      story.expiresAt !== null &&
      story.expiresAt <= new Date(),
    orderId: story.orderId,
    orderNumber: story.orderNumber,
    rejectionReason: story.rejectionReason,
    viewCount: story.viewCount,
    reviewedAt: story.reviewedAt?.toISOString() ?? null,
  };
}
