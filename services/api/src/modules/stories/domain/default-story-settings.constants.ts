import type { StorySettings } from './story-settings.type';

/** The rules until an admin saves some: reviewed before they show, for 24 hours. */
export const DEFAULT_STORY_SETTINGS: StorySettings = {
  moderation: 'pre',
  visibilityHours: 24,
};
