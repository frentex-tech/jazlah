import type { Prisma } from '@infra/database/generated/prisma/client';

/** What every shipment read carries: its history, oldest first, and its order's number, day and window (one query, no read per item). */
export const SHIPMENT_INCLUDE = {
  history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
  order: {
    select: {
      number: true,
      fulfilmentDate: true,
      windowStart: true,
      windowEnd: true,
    },
  },
} satisfies Prisma.ShipmentInclude;
