import type { Prisma } from '@infra/database/generated/prisma/client';
import type { COOKING_JOB_INCLUDE } from './cooking-job-include.constants';

/** A `cooking_jobs` row as `COOKING_JOB_INCLUDE` reads it. */
export type CookingJobRow = Prisma.CookingJobGetPayload<{
  include: typeof COOKING_JOB_INCLUDE;
}>;
