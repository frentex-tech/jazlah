import type { FeedTypeRef } from '../domain/feed-type-ref.type';
import type { FeedTypeRefResponseDto } from './dto/feed-type-ref-response.dto';

/** A feed type as a listing, request or application names it. */
export function toFeedTypeRefResponse(
  type: FeedTypeRef,
): FeedTypeRefResponseDto {
  return { id: type.id, code: type.code, name: { ...type.name } };
}
