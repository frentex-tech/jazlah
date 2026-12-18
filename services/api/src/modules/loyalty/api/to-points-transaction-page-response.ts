import type { Page } from '@common/pagination/page.type';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import type { PointsTransaction } from '../domain/points-transaction.type';
import type { PointsTransactionPageResponseDto } from './dto/points-transaction-page-response.dto';

export function toPointsTransactionPageResponse(
  page: Page<PointsTransaction>,
): PointsTransactionPageResponseDto {
  return {
    items: page.items.map((entry) => ({
      id: entry.id,
      type: entry.type,
      points: entry.points,
      balanceAfterPoints: entry.balanceAfterPoints,
      orderId: entry.orderId,
      note: entry.note,
      expiresAt: entry.expiresAt?.toISOString() ?? null,
      createdAt: entry.createdAt.toISOString(),
    })),
    nextCursor: toNextCursor(page),
  };
}
