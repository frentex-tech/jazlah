import { z } from 'zod';
import { PRODUCT_FULFILMENTS } from '../domain/product-fulfilments.constants';
import { PRODUCT_ORDER_TYPES } from '../domain/product-order-types.constants';
import { PRODUCT_PACKAGINGS } from '../domain/product-packagings.constants';
import { PRODUCT_STATUSES } from '../domain/product-statuses.constants';
import type { ProductCardPageResponseDto } from './dto/product-card-page-response.dto';
import type { PublicProductResponseDto } from './dto/public-product-response.dto';

const text = z.object({ ar: z.string(), en: z.string() });
const named = z.object({ id: z.string(), name: text });
const vendor = z.object({ id: z.string(), name: text.nullable() });
const packaging = z.enum(PRODUCT_PACKAGINGS);
const cooking = {
  orderType: z.enum(PRODUCT_ORDER_TYPES),
  dishId: z.string().nullable(),
  dish: named.nullable(),
  servesPeople: z.number().nullable(),
  cookReadyDate: z.string().nullable(),
  readyInMinutes: z.number().nullable(),
};

/**
 * The public catalog's answers as the cache gives them back (JSON text): each schema
 * names every property of its response DTO, so a cached answer is the same answer. The
 * `satisfies` lines fail the build when a DTO gains a property its schema lacks.
 */
export const CACHED_PRODUCT_CARD_PAGE = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      vendor,
      name: text,
      categoryId: z.string(),
      meatTypeId: z.string().nullable(),
      status: z.enum(PRODUCT_STATUSES),
      isAvailable: z.boolean(),
      minPriceHalalas: z.number().nullable(),
      coverUrl: z.string().nullable(),
      createdAt: z.coerce.date(),
      ratingAvg: z.number().nullable().optional(),
      ratingCount: z.number().nullable().optional(),
      pointsToEarn: z.number().nullable().optional(),
      minPriceWeightGrams: z.number().nullable().optional(),
      ...cooking,
    }),
  ),
  nextCursor: z.string().nullable(),
}) satisfies z.ZodType<ProductCardPageResponseDto>;

export const CACHED_PUBLIC_PRODUCT = z.object({
  id: z.string(),
  vendor,
  name: text,
  description: z.object({
    ar: z.string().nullable(),
    en: z.string().nullable(),
  }),
  category: named,
  meatType: named.nullable(),
  fulfilment: z.enum(PRODUCT_FULFILMENTS),
  isAvailable: z.boolean(),
  images: z.array(
    z.object({ mediaId: z.string(), url: z.string().nullable() }),
  ),
  sizes: z.array(
    z.object({
      id: z.string(),
      approxWeightGrams: z.number(),
      priceHalalas: z.number(),
      tag: text.nullable(),
      isAvailable: z.boolean(),
    }),
  ),
  defaultSizeId: z.string().nullable(),
  cuttings: z.array(
    z.object({
      cuttingStyleId: z.string(),
      name: text,
      extraPriceHalalas: z.number(),
    }),
  ),
  packagings: z.array(z.object({ packaging, extraPriceHalalas: z.number() })),
  exclusions: z.array(named),
  incompatiblePairs: z.array(
    z.object({ cuttingStyleId: z.string(), packaging }),
  ),
  minPriceHalalas: z.number(),
  ratingAvg: z.number().nullable().optional(),
  ratingCount: z.number().nullable().optional(),
  pointsToEarn: z.number().nullable().optional(),
  ...cooking,
  cookOptions: z.array(
    z.object({
      dishId: z.string(),
      name: text,
      servesPeople: z.number(),
      extraPriceHalalas: z.number(),
    }),
  ),
  cookAvailability: z
    .object({ earliestDate: z.string(), sameDayCutoff: z.string().nullable() })
    .nullable(),
}) satisfies z.ZodType<PublicProductResponseDto>;
