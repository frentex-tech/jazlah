import type { Prisma } from '@infra/database/generated/prisma/client';

/**
 * What a cooking job is read with: its items in the order's line order, its kitchen's
 * name and, read only, what its screens show of the order (number, status, note, the
 * store and address snapshots). DECISIONS.md, KIT-API-2: one query per list rather
 * than an order load per job.
 */
export const COOKING_JOB_INCLUDE = {
  items: { orderBy: { orderItem: { position: 'asc' } } },
  kitchen: { select: { id: true, nameAr: true, nameEn: true } },
  order: {
    select: {
      number: true,
      status: true,
      orderType: true,
      notes: true,
      vendorSnapshot: true,
      addressSnapshot: true,
    },
  },
} satisfies Prisma.CookingJobInclude;
