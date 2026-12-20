import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { AdminRatingPageResponseDto } from './dto/admin-rating-page-response.dto';
import type { AdminRatingResponseDto } from './dto/admin-rating-response.dto';
import type { ListAdminRatingsQueryDto } from './dto/list-admin-ratings-query.dto';
import { RATINGS_AUDIT } from './ratings-audit-actions.constants';
import { toAdminRatingResponse } from './to-admin-rating-response';

/** Who acts on a rating, for its audit entry. */
type Actor = Readonly<{ userId: string; ip: string | null }>;

/**
 * Ratings moderation (FR-RAT-02): the list, and hiding or showing again a rating's
 * comment. A change is one conditional update (hiding a hidden rating, or showing a
 * visible one, changes nothing and writes no audit entry), audited with the reason.
 */
@Injectable()
export class AdminRatingsService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async list(
    query: ListAdminRatingsQueryDto,
  ): Promise<AdminRatingPageResponseDto> {
    const request = toPageRequest(query);
    const rows = await this.db.client.rating
      .findMany({
        where: {
          ...(query.vendorId === undefined ? {} : { vendorId: query.vendorId }),
          ...(query.hidden === undefined ? {} : { isHidden: query.hidden }),
          ...(query.maxStars === undefined
            ? {}
            : { vendorStars: { lte: query.maxStars } }),
          ...keysetAfter(request.cursor),
        },
        orderBy: [...KEYSET_ORDER],
        take: request.limit + 1,
      })
      .catch(mapPrismaError);
    const page = toPage(rows, request.limit);
    return {
      items: page.items.map(toAdminRatingResponse),
      nextCursor: toNextCursor(page),
    };
  }

  /** NOT_FOUND for an unknown rating. */
  hide(
    id: string,
    reason: string,
    actor: Actor,
  ): Promise<AdminRatingResponseDto> {
    return this.transactions.run(async () => {
      const { count } = await this.db.client.rating
        .updateMany({
          where: { id, isHidden: false },
          data: {
            isHidden: true,
            hiddenReason: reason,
            hiddenBy: actor.userId,
            hiddenAt: this.clock.now(),
          },
        })
        .catch(mapPrismaError);
      const row = await this.find(id);
      if (count > 0) {
        await this.audit.write({
          actorId: actor.userId,
          ...RATINGS_AUDIT.hidden,
          entityId: id,
          entityLabel: row.orderNumber,
          before: { isHidden: 'false' },
          after: { isHidden: 'true', reason },
          ip: actor.ip,
        });
      }
      return toAdminRatingResponse(row);
    });
  }

  /** NOT_FOUND for an unknown rating. */
  unhide(id: string, actor: Actor): Promise<AdminRatingResponseDto> {
    return this.transactions.run(async () => {
      const { count } = await this.db.client.rating
        .updateMany({
          where: { id, isHidden: true },
          data: {
            isHidden: false,
            hiddenReason: null,
            hiddenBy: null,
            hiddenAt: null,
          },
        })
        .catch(mapPrismaError);
      const row = await this.find(id);
      if (count > 0) {
        await this.audit.write({
          actorId: actor.userId,
          ...RATINGS_AUDIT.unhidden,
          entityId: id,
          entityLabel: row.orderNumber,
          before: { isHidden: 'true' },
          after: { isHidden: 'false' },
          ip: actor.ip,
        });
      }
      return toAdminRatingResponse(row);
    });
  }

  private async find(id: string) {
    const row = await this.db.client.rating
      .findUnique({ where: { id } })
      .catch(mapPrismaError);
    if (row === null) throw new AppError(ErrorCode.NOT_FOUND);
    return row;
  }
}
