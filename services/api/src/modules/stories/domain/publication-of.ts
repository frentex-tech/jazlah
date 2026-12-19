import type { StoryPublication } from './new-story.type';
import type { StorySettings } from './story-settings.type';

const HOUR_MS = 3_600_000;

/** A story published `now`: approved, showing for the visibility hours. */
export function publishedAt(
  settings: StorySettings,
  now: Date,
): Readonly<{ status: 'approved'; publishedAt: Date; expiresAt: Date }> {
  return {
    status: 'approved',
    publishedAt: now,
    expiresAt: new Date(now.getTime() + settings.visibilityHours * HOUR_MS),
  };
}

/** How a new story starts: published at once under post-moderation (or when an admin posts it), else pending. */
export function publicationOf(
  settings: StorySettings,
  now: Date,
  postedByAdmin = false,
): StoryPublication {
  return postedByAdmin || settings.moderation === 'post'
    ? publishedAt(settings, now)
    : { status: 'pending', publishedAt: null, expiresAt: null };
}
