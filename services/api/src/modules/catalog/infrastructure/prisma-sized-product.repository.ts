import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { SizedProduct } from '../domain/sized-product.type';
import type { SizedProductFilter } from '../domain/sized-product-filter.type';
import type { SizedProductRepository } from '../domain/ports/sized-product.repository.port';
import { toProductOrderType } from './product.mapper';

/** `SizedProductRepository` on `products` (index on `order_type, status`), their sizes and first image. */
@Injectable()
export class PrismaSizedProductRepository implements SizedProductRepository {
  constructor(private readonly db: DbContext) {}

  async list(filter: SizedProductFilter): Promise<SizedProduct[]> {
    if (filter.productIds?.length === 0) return [];
    try {
      const rows = await this.db.client.product.findMany({
        where: {
          ...(filter.vendorId === undefined
            ? {}
            : { vendorId: filter.vendorId }),
          ...(filter.productIds === undefined
            ? {}
            : { id: { in: [...filter.productIds] } }),
          ...(filter.orderType === undefined
            ? {}
            : { orderType: filter.orderType }),
          ...(filter.status === undefined ? {} : { status: filter.status }),
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          vendorId: true,
          status: true,
          orderType: true,
          isAvailable: true,
          category: { select: { isWholeAnimal: true } },
          nameAr: true,
          nameEn: true,
          images: {
            orderBy: { position: 'asc' },
            take: 1,
            select: { mediaId: true },
          },
          sizes: {
            orderBy: { position: 'asc' },
            select: {
              id: true,
              approxWeightGrams: true,
              isAvailable: true,
              tagAr: true,
              tagEn: true,
            },
          },
        },
      });
      return rows.map((row) => ({
        id: row.id,
        vendorId: row.vendorId,
        status: row.status,
        orderType: toProductOrderType(row.orderType),
        isAvailable: row.isAvailable,
        isWholeAnimal: row.category.isWholeAnimal,
        name: { ar: row.nameAr, en: row.nameEn },
        coverMediaId: row.images[0]?.mediaId ?? null,
        sizes: row.sizes.map((size) => ({
          id: size.id,
          approxWeightGrams: size.approxWeightGrams,
          isAvailable: size.isAvailable,
          tag:
            size.tagAr === null || size.tagEn === null
              ? null
              : { ar: size.tagAr, en: size.tagEn },
        })),
      }));
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
