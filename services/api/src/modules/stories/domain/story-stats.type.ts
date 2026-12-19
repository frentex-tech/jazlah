import type { StoryStatus } from './story-status.type';

/** The stories review header: counts by state and the review stats. */
export type StoryStats = Readonly<
  Record<StoryStatus, number> & {
    /** Published since the start of this Riyadh week (Sunday 00:00). */
    publishedThisWeek: number;
    /** Average minutes from posting to approve or reject over the last 30 days; null for none. */
    avgReviewMinutes: number | null;
    /** `story_published` bonus points given over the last 30 days. */
    pointsAwarded: number;
  }
>;
