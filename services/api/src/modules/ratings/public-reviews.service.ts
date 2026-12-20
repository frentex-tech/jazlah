import { Injectable } from '@nestjs/common';
import type { PageQueryDto } from '@common/dto/page-query.dto';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { RatingSummaryResponseDto } from './dto/rating-summary-response.dto';
import type { ReviewPageResponseDto } from './dto/review-page-response.dto';

type Summary = { avg: number | null; count: number };

/**
 * Public reviews (FR-RAT-02): a store's (its store stars) and a product's (the order
 * stars of the orders it was in), newest first, with the average and count over every
 * rating. A hidden rating keeps its stars in both; only its comment is withheld.
 */
@Injectable()
export class PublicReviewsService {
  constructor(private readonly db: DbContext) {}

  async ofVendor(
    vendorId: string,
    query: PageQueryDto,
  ): Promise<ReviewPageResponseDto> {
    const [summary] = await this.db.client.$queryRaw<Summary[]>`
      SELECT round(avg("vendor_stars"), 1)::float8 AS "avg", count(*)::int AS "count"
      FROM "ratings" WHERE "vendor_id" = ${vendorId}::uuid`.catch(
      mapPrismaError,
    );
    return this.page({ vendorId }, 'vendorStars', summary, query);
  }

  async ofProduct(
    productId: string,
    query: PageQueryDto,
  ): Promise<ReviewPageResponseDto> {
    const [summary] = await this.db.client.$queryRaw<Summary[]>`
      SELECT round(avg(r."order_stars"), 1)::float8 AS "avg", count(*)::int AS "count"
      FROM "ratings" r JOIN "rating_products" p ON p."rating_id" = r."id"
      WHERE p."product_id" = ${productId}::uuid`.catch(mapPrismaError);
    return this.page(
      { products: { some: { productId } } },
      'orderStars',
      summary,
      query,
    );
  }

  private async page(
    where: { vendorId: string } | { products: { some: { productId: string } } },
    stars: 'vendorStars' | 'orderStars',
    summary: Summary | undefined,
    query: PageQueryDto,
  ): Promise<ReviewPageResponseDto> {
    const request = toPageRequest(query);
    const rows = await this.db.client.rating
      .findMany({
        where: { ...where, ...keysetAfter(request.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: request.limit + 1,
      })
      .catch(mapPrismaError);
    const page = toPage(rows, request.limit);
    const totals: RatingSummaryResponseDto = {
      ratingAvg: summary?.avg ?? null,
      ratingCount: summary?.count ?? 0,
    };
    return {
      summary: totals,
      items: page.items.map((row) => ({
        id: row.id,
        authorName: row.authorName,
        stars: row[stars],
        comment: row.isHidden ? null : row.comment,
        createdAt: row.createdAt,
      })),
      nextCursor: toNextCursor(page),
    };
  }
}
