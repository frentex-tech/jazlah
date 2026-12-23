import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { AdhaProduct } from '../domain/adha-product.type';
import type { AdhaProductFilter } from '../domain/adha-product-filter.type';
import type { AdhaProductRepository } from '../domain/ports/adha-product.repository.port';

/** `AdhaProductRepository` on `products` (index on `order_type, status`), their cuttings and meat type. */
@Injectable()
export class PrismaAdhaProductRepository implements AdhaProductRepository {
  constructor(private readonly db: DbContext) {}

  async list(filter: AdhaProductFilter): Promise<AdhaProduct[]> {
    if (filter.productIds?.length === 0) return [];
    try {
      const rows = await this.db.client.product.findMany({
        where: {
          orderType: 'adha',
          ...(filter.vendorId === undefined
            ? {}
            : { vendorId: filter.vendorId }),
          ...(filter.productIds === undefined
            ? {}
            : { id: { in: [...filter.productIds] } }),
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          vendorId: true,
          status: true,
          // Read-only joins to the vendor's and category's state, as the public page's.
          vendor: { select: { status: true } },
          category: { select: { isActive: true } },
          meatType: { select: { id: true, nameAr: true, nameEn: true } },
          cuttings: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            select: {
              cuttingStyle: {
                select: { id: true, nameAr: true, nameEn: true },
              },
            },
          },
        },
      });
      return rows.map((row) => ({
        id: row.id,
        vendorId: row.vendorId,
        isVisible:
          row.status === 'published' &&
          row.vendor.status === 'active' &&
          row.category.isActive,
        meatType:
          row.meatType === null
            ? null
            : {
                id: row.meatType.id,
                name: { ar: row.meatType.nameAr, en: row.meatType.nameEn },
              },
        cuts: row.cuttings.map(({ cuttingStyle }) => ({
          id: cuttingStyle.id,
          name: { ar: cuttingStyle.nameAr, en: cuttingStyle.nameEn },
        })),
      }));
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
