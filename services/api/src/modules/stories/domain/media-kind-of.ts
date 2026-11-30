import type { StoryMediaKind } from './story-media-kind.type';

/** The kind of a story's file from its real type: a video type is a video, anything else a photo. */
export function mediaKindOf(contentType: string | null): StoryMediaKind {
  return contentType?.startsWith('video/') === true ? 'video' : 'photo';
}
