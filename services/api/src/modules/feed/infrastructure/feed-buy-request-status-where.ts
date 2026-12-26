import type { Prisma } from '@infra/database/generated/prisma/client';
import type { FeedBuyRequestStatus } from '../domain/feed-buy-request-status.type';

/** D-7: the stored status that reads as `status` at `now`; every one without it. */
export function feedBuyRequestStatusWhere(
  status: FeedBuyRequestStatus | null,
  now: Date,
): Prisma.FeedBuyRequestWhereInput {
  switch (status) {
    case null:
      return {};
    case 'open':
      return { status: 'open', expiresAt: { gt: now } };
    case 'expired':
      return {
        OR: [
          { status: 'expired' },
          { status: 'open', expiresAt: { lte: now } },
        ],
      };
    case 'closed':
    case 'removed':
      return { status };
  }
}
