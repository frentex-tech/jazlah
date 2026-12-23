import type { Prisma } from '@infra/database/generated/prisma/client';

/** What every request read brings: the type, the lines in position order and the timeline oldest first. */
export const OCCASION_REQUEST_INCLUDE = {
  type: { select: { id: true, code: true, nameAr: true, nameEn: true } },
  lines: { orderBy: { position: 'asc' } },
  events: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
} as const satisfies Prisma.OccasionRequestInclude;
