import type { Prisma } from '@infra/database/generated/prisma/client';
import type { FeedListingStatus } from '../domain/feed-listing-status.type';

/** D-7: the stored status that reads as `status` at `now`; every one but `deleted` without it. */
export function feedListingStatusWhere(
  status: Exclude<FeedListingStatus, 'deleted'> | undefined,
  now: Date,
): Prisma.FeedListingWhereInput {
  switch (status) {
    case undefined:
      return { status: { not: 'deleted' } };
    case 'active':
    case 'paused':
      return { status, expiresAt: { gt: now } };
    case 'expired':
      return {
        OR: [
          { status: 'expired' },
          { status: { in: ['active', 'paused'] }, expiresAt: { lte: now } },
        ],
      };
    case 'removed':
      return { status: 'removed' };
  }
}
