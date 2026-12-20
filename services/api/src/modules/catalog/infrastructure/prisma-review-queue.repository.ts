import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { DbContext } from '@infra/database/db-context';
import { Prisma } from '@infra/database/generated/prisma/client';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { ReviewQueueRepository } from '../domain/ports/review-queue.repository.port';
import type { ReviewQueueFilter } from '../domain/review-queue-filter.type';
import type { ReviewQueueItem } from '../domain/review-queue-item.type';
import { REVIEW_QUEUE_ROW_SCHEMA } from './review-queue-row.schema';

const COUNT_SCHEMA = z.object({ count: z.number().int() });

/**
 * The review queue in one query: products (a submission waiting, dated by `submitted_at`;
 * published or rejected by an admin, dated by `reviewed_at`) and change requests (pending,
 * dated by their `created_at`, the edit that opened them; approved or rejected, by
 * `reviewed_at`), named with their live product, as one list, newest first, keyset on
 * (date, id). Raw SQL because Prisma cannot page a union. A product shows by its status
 * now: a published product later edited stays `approved` with its first decision.
 * shortcut: no index on the decision dates; the catalog holds hundreds of products, so it
 * sorts in memory. Index it if they reach thousands.
 */
@Injectable()
export class PrismaReviewQueueRepository implements ReviewQueueRepository {
  constructor(private readonly db: DbContext) {}

  async list(
    filter: ReviewQueueFilter,
    page: PageRequest,
  ): Promise<Page<ReviewQueueItem>> {
    const cursorAt = page.cursor?.createdAt ?? null;
    const cursorId = page.cursor?.id ?? null;
    try {
      const rows = await this.db.client.$queryRaw<unknown[]>`
        SELECT * FROM (${ITEMS}) q
        WHERE ${matches(filter)}
          AND (${cursorAt}::timestamptz IS NULL
               OR (q."at", q."id"::uuid) < (${cursorAt}::timestamptz, ${cursorId}::uuid))
        ORDER BY q."at" DESC, q."id"::uuid DESC
        LIMIT ${page.limit + 1}`;
      const items = rows
        .map((row) => REVIEW_QUEUE_ROW_SCHEMA.parse(row))
        .map((row): ReviewQueueItem => ({
          kind: row.kind,
          id: row.id,
          productId: row.productId,
          changeRequestId: row.changeRequestId,
          vendorId: row.vendorId,
          name: { ar: row.nameAr, en: row.nameEn },
          submittedAt: row.submittedAt,
          status: row.status,
          reviewedAt: row.reviewedAt,
        }));
      const shown = items.slice(0, page.limit);
      const last = shown.at(-1);
      return {
        items: shown,
        nextCursor:
          items.length > page.limit && last !== undefined
            ? { createdAt: last.reviewedAt ?? last.submittedAt, id: last.id }
            : null,
      };
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async count(filter: ReviewQueueFilter): Promise<number> {
    try {
      const rows = await this.db.client.$queryRaw<unknown[]>`
        SELECT count(*)::int AS "count" FROM (${ITEMS}) q
        WHERE ${matches(filter)}`;
      return COUNT_SCHEMA.parse(rows[0]).count;
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** Every reviewable item with its queue status and sort date (`at`). */
const ITEMS = Prisma.sql`
  SELECT 'product' AS "kind", p."id"::text AS "id", p."id"::text AS "productId",
         NULL::text AS "changeRequestId", p."vendor_id"::text AS "vendorId",
         p."name_ar" AS "nameAr", p."name_en" AS "nameEn",
         p."submitted_at" AS "submittedAt",
         CASE p."status" WHEN 'pending_review' THEN 'pending'
                         WHEN 'published' THEN 'approved' ELSE 'rejected' END AS "status",
         CASE WHEN p."status" = 'pending_review' THEN NULL ELSE p."reviewed_at" END AS "reviewedAt",
         CASE WHEN p."status" = 'pending_review' THEN p."submitted_at" ELSE p."reviewed_at" END AS "at"
  FROM "products" p
  WHERE p."submitted_at" IS NOT NULL
    AND (p."status" = 'pending_review'
         OR (p."status" IN ('published', 'rejected') AND p."reviewed_at" IS NOT NULL))
  UNION ALL
  SELECT 'change_request', r."id"::text, r."product_id"::text, r."id"::text,
         p."vendor_id"::text, p."name_ar", p."name_en", r."created_at",
         r."status"::text, r."reviewed_at",
         CASE WHEN r."status" = 'pending' THEN r."created_at" ELSE r."reviewed_at" END
  FROM "product_change_requests" r
  JOIN "products" p ON p."id" = r."product_id"
  WHERE r."status" = 'pending'
     OR (r."status" IN ('approved', 'rejected') AND r."reviewed_at" IS NOT NULL)`;

function matches(filter: ReviewQueueFilter): Prisma.Sql {
  const kind = filter.kind ?? null;
  const vendorId = filter.vendorId ?? null;
  return Prisma.sql`q."status" = ${filter.status ?? 'pending'}
    AND (${kind}::text IS NULL OR q."kind" = ${kind}::text)
    AND (${vendorId}::uuid IS NULL OR q."vendorId"::uuid = ${vendorId}::uuid)`;
}
