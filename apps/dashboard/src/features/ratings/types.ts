// Ratings moderation (RAT-DSH-1), as the generated client types them (RAT-API-1 #621). Plain TS: the unit tests run under node.
import type { Schemas } from '../../api/client.ts';

export type Rating = Schemas['AdminRatingResponseDto'];
export type RatingPage = Schemas['AdminRatingPageResponseDto'];
export type RatingQuery = { vendorId?: string; hidden?: 'true' | 'false'; maxStars?: number; cursor?: string };
export const RATING_ACTIONS = ['hide', 'unhide'] as const;
export type RatingAction = (typeof RATING_ACTIONS)[number];
/** The hide reason, 1 to 200 characters after trimming (HideRatingDto). */
export const REASON_MAX = 200;
