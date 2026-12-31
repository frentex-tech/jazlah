import type { Prisma } from '@infra/database/generated/prisma/client';

/** What a product list reads per row: the card's fields, the first image, its dish and cook options' dishes. */
export const PRODUCT_SUMMARY_SELECT = {
  id: true,
  vendorId: true,
  categoryId: true,
  meatTypeId: true,
  status: true,
  isAvailable: true,
  nameAr: true,
  nameEn: true,
  minPriceHalalas: true,
  createdAt: true,
  images: { where: { position: 0 }, select: { mediaId: true } },
  sizes: {
    orderBy: [{ priceHalalas: 'asc' }, { position: 'asc' }],
    take: 1,
    select: { approxWeightGrams: true },
  },
  cuttings: {
    orderBy: { extraPriceHalalas: 'asc' },
    take: 1,
    select: { extraPriceHalalas: true },
  },
  orderType: true,
  dishId: true,
  dish: {
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      servesPeople: true,
      isActive: true,
    },
  },
  cookOptions: {
    select: { dishId: true, dish: { select: { isActive: true } } },
  },
} satisfies Prisma.ProductSelect;
