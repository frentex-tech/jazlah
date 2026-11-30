import type { STORY_STATUSES } from './story-statuses.constants';

/** A story's review state. */
export type StoryStatus = (typeof STORY_STATUSES)[number];
