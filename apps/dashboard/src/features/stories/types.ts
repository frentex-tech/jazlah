import type { Schemas } from '@/api/client';

export type Story = Schemas['StoryResponseDto'];
export type StoryPage = Schemas['StoryPageResponseDto'];
export const STORY_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type StoryStatus = (typeof STORY_STATUSES)[number];
