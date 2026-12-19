import type { STORY_MODERATION_MODES } from './story-moderation-modes.constants';

/** The stories rules an admin sets. */
export type StorySettings = Readonly<{
  moderation: (typeof STORY_MODERATION_MODES)[number];
  /** How long a story shows once published, 1 to 168 hours. */
  visibilityHours: number;
}>;
