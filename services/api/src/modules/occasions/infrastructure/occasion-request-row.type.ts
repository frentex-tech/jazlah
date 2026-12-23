import type { Prisma } from '@infra/database/generated/prisma/client';
import type { OCCASION_REQUEST_INCLUDE } from './occasion-request-include.constants';

/** An `occasion_requests` row read with `OCCASION_REQUEST_INCLUDE`. */
export type OccasionRequestRow = Prisma.OccasionRequestGetPayload<{
  include: typeof OCCASION_REQUEST_INCLUDE;
}>;
