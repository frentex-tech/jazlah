import type { STORY_AUTHOR_TYPES } from './story-author-types.constants';

/** Who posted a story. */
export type StoryAuthorType = (typeof STORY_AUTHOR_TYPES)[number];
