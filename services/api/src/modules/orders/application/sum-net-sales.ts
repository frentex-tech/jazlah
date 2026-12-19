import { Money } from '@common/money/money';
import type { OrderOverviewScope } from '../domain/order-overview-scope.type';
import type { OrderSalesTotals } from '../domain/order-sales-totals.type';
import type { OrderRefundTotals } from '../domain/ports/order-refund-totals.port';
import type { OrderStatsRepository } from '../domain/ports/order-stats.repository.port';

/**
 * The orders placed in [start, end) that count as sales, with what was refunded of them
 * (succeeded refunds only): the KPIs' and the overview's one source of sales.
 */
export async function sumNetSales(
  stats: OrderStatsRepository,
  refunds: OrderRefundTotals,
  start: Date,
  end: Date,
  scope: OrderOverviewScope = {},
): Promise<OrderSalesTotals> {
  const { orderIds, ...sales } = await stats.sumSales(start, end, scope);
  const refunded = await refunds.refundedOf(orderIds);
  return {
    ...sales,
    refundedHalalas: Money.sum(
      [...refunded.values()].map((halalas) => Money.of(halalas)),
    ).halalas,
  };
}
