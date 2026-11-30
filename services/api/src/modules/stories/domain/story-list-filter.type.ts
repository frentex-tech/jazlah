import type { StoryStatus } from './story-status.type';

/** Which stories a list shows: one customer's, in one status, or both; empty for all. */
export type StoryListFilter = Readonly<{
  userId?: string;
  status?: StoryStatus;
}>;
