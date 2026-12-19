import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { CustomerOrderSummary } from '../domain/customer-order-summary.type';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';
import {
  ORDER_REFUND_TOTALS,
  type OrderRefundTotals,
} from '../domain/ports/order-refund-totals.port';

const NO_ORDERS: CustomerOrderSummary = {
  ordersCount: 0,
  spentHalalas: 0,
  lastOrderAt: null,
};

/**
 * The orders of each of these customers, for the admin customers list and detail
 * (ADM-API-2): how many they placed, what they spent net of refunds, and their last
 * order; a customer with none gets zeros. Reads only.
 */
@Injectable()
export class GetCustomerOrderSummariesUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: OrderStatsRepository,
    @Inject(ORDER_REFUND_TOTALS)
    private readonly refunds: OrderRefundTotals,
  ) {}

  async execute(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, CustomerOrderSummary>> {
    if (userIds.length === 0) return new Map();
    const totals = await this.stats.totalsByCustomer(userIds);
    const byUser = new Map(totals.map((row) => [row.userId, row]));
    // One read for every customer's sales: succeeded refunds only.
    const refunded = await this.refunds.refundedOf(
      totals.flatMap((row) => row.saleOrderIds),
    );
    return new Map(
      userIds.map((userId) => {
        const row = byUser.get(userId);
        return [
          userId,
          row === undefined
            ? NO_ORDERS
            : {
                ordersCount: row.orders,
                spentHalalas: Money.of(row.totalHalalas).subtract(
                  Money.sum(
                    row.saleOrderIds.map((id) =>
                      Money.of(refunded.get(id) ?? 0),
                    ),
                  ),
                ).halalas,
                lastOrderAt: row.lastOrderAt,
              },
        ];
      }),
    );
  }
}
