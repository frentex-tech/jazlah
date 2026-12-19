import { z } from 'zod';
import { AUTHOR_TYPES, CAPTION_MAX, HOURS, LINK_KINDS, MODERATIONS, STORY_MEDIA, STORY_STATUSES, type OfferStory, type StorySettings } from './types';

// What the stories routes accept, checked before the API is called (the API checks again).
export const StoryQuerySchema = z.object({ status: z.enum(STORY_STATUSES).default('pending'), authorType: z.enum(AUTHOR_TYPES).optional(), cursor: z.string().max(500).optional() });
export const SettingsSchema = z.object({ moderation: z.enum(MODERATIONS), visibilityHours: z.number().int().min(HOURS.min).max(HOURS.max) }) satisfies z.ZodType<StorySettings, unknown>;
export const OfferStorySchema = z.object({
  mediaId: z.uuid(),
  caption: z.string().trim().max(CAPTION_MAX).nullish(),
  link: z.object({ kind: z.enum(LINK_KINDS), id: z.uuid() }).nullish(),
}) satisfies z.ZodType<OfferStory, unknown>;

/** The upload ticket of a story's photo or video (`stories.media`, docs/frontend/uploads.md). */
export const StoryUploadSchema = z.object({ purpose: z.literal('stories.media'), contentType: z.enum(STORY_MEDIA), fileName: z.string().max(255).optional() });
