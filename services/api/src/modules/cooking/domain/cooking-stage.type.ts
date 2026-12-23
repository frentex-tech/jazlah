import type { COOKING_STAGES } from './cooking-job-lookups.constants';

/** One of `COOKING_STAGES`. */
export type CookingStage = (typeof COOKING_STAGES)[number];
