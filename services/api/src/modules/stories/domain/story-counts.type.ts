import type { StoryStatus } from './story-status.type';

/** Stories by state; `approved` counts the live ones, `expired` the approved ones past their end. */
export type StoryCounts = Readonly<Record<StoryStatus | 'expired', number>>;
