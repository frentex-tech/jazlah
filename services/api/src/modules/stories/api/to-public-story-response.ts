import type { StoryView } from '../domain/story-view.type';
import type { PublicStoryResponseDto } from './dto/public-story-response.dto';

/** A story as the public feed shows it. */
export function toPublicStoryResponse(view: StoryView): PublicStoryResponseDto {
  const { story } = view;
  return {
    id: story.id,
    mediaKind: story.mediaKind,
    mediaUrl: view.mediaUrl,
    durationMs: story.mediaDurationMs,
    authorType: story.authorType,
    authorName: story.authorName,
    caption: story.caption,
    link: story.link,
    vendor: view.vendor,
    createdAt: story.createdAt.toISOString(),
    publishedAt: story.publishedAt?.toISOString() ?? null,
    expiresAt: story.expiresAt?.toISOString() ?? null,
  };
}
