import type { Prisma } from '@infra/database/generated/prisma/client';

/** Counts paid and COD orders, and unpaid orders whose deadline has not passed. */
export function liveRedemptions(now: Date): Prisma.CouponRedemptionWhereInput {
  return {
    order: {
      status: { not: 'cancelled' },
      OR: [
        { status: { not: 'pending_payment' } },
        { expiresAt: null },
        { expiresAt: { gte: now } },
      ],
    },
  };
}
