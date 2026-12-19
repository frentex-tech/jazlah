import { toNextCursor } from '@common/pagination/to-next-cursor';
import type { PointsHistoryView } from '../application/points-history-view.type';
import type { PointsTransactionPageResponseDto } from './dto/points-transaction-page-response.dto';

export function toPointsTransactionPageResponse({
  page,
  orders,
}: PointsHistoryView): PointsTransactionPageResponseDto {
  return {
    items: page.items.map((entry) => {
      const order =
        entry.orderId === null ? undefined : orders.get(entry.orderId);
      return {
        id: entry.id,
        type: entry.type,
        points: entry.points,
        balanceAfterPoints: entry.balanceAfterPoints,
        orderId: entry.orderId,
        orderNumber: order?.number ?? null,
        orderAmountHalalas: order?.amountHalalas ?? null,
        note: entry.note,
        expiresAt: entry.expiresAt?.toISOString() ?? null,
        createdAt: entry.createdAt.toISOString(),
      };
    }),
    nextCursor: toNextCursor(page),
  };
}
