import type { FeedType } from '../domain/feed-type.type';
import type { FeedTypeResponseDto } from './dto/feed-type-response.dto';
import { toFeedTypeRefResponse } from './to-feed-type-ref-response';

/** A visible feed type as the public list answers it. */
export function toFeedTypeResponse(type: FeedType): FeedTypeResponseDto {
  return { ...toFeedTypeRefResponse(type), sortOrder: type.sortOrder };
}
