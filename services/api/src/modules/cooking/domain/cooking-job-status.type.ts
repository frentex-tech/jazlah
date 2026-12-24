import type { COOKING_JOB_STATUSES } from './cooking-job-lookups.constants';

/** One of `COOKING_JOB_STATUSES`. */
export type CookingJobStatus = (typeof COOKING_JOB_STATUSES)[number];
