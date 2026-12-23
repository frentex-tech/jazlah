import type { Prisma } from '@infra/database/generated/prisma/client';

/** What an `Order` is read with: its lines in order and its history, oldest first. */
export const WITH_DETAILS = {
  items: { orderBy: { position: 'asc' } },
  history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.OrderInclude;
