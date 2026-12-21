import type { Schemas } from '../../api/client.ts';

export type Story = Schemas['StoryResponseDto'];
export type StoryPage = Schemas['StoryPageResponseDto'];
export type StoryCounts = Schemas['StoryCountsResponseDto'];
export type StorySettings = Schemas['StorySettingsResponseDto'];
export type OfferStory = Schemas['CreateOfferStoryDto'];
/** The review tabs: `approved` is live stories only, `expired` the approved ones past their time (A-16, #664). */
export const STORY_STATUSES = ['pending', 'approved', 'expired', 'rejected', 'hidden'] as const satisfies readonly (Story['status'] | 'expired')[];
export type StoryStatus = (typeof STORY_STATUSES)[number];
export const AUTHOR_TYPES = ['customer', 'vendor', 'platform'] as const satisfies readonly Schemas['StoryAuthorType'][];
export type AuthorType = (typeof AUTHOR_TYPES)[number];
export const MODERATIONS = ['pre', 'post'] as const satisfies readonly Schemas['StoryModeration'][];
export const LINK_KINDS = ['product', 'store'] as const satisfies readonly Schemas['StoryLinkKind'][];
/** The settings' visibility bounds, in hours (1 to 7 days). */
export const HOURS = { min: 1, max: 168 } as const;
export const CAPTION_MAX = 300;
/** What a story upload may be (`stories.media`). */
export const STORY_MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'] as const;

/** Whether an approved story is still in the feed: the API says when it has ended; `now` covers a page left open. */
export const isLive = (s: Pick<Story, 'status' | 'expiresAt' | 'isExpired'>, now = Date.now()) => s.status === 'approved' && !s.isExpired && !!s.expiresAt && Date.parse(s.expiresAt) > now;
