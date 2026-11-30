import type { STORY_MEDIA_KINDS } from './story-media-kinds.constants';

/** A story's kind of file. */
export type StoryMediaKind = (typeof STORY_MEDIA_KINDS)[number];
