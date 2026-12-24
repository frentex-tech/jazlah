import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { AdhaOrder } from '../domain/adha-order.type';
import type { AdhaOrderFilter } from '../domain/adha-order-filter.type';
import {
  ADHA_ORDER_REPOSITORY,
  type AdhaOrderRepository,
} from '../domain/ports/adha-order.repository.port';
import {
  ORDER_REFUND_TOTALS,
  type OrderRefundTotals,
} from '../domain/ports/order-refund-totals.port';

/**
 * The orders holding Eid al-Adha slots now, for the slaughter list (contract §5.2): not
 * cancelled, an unpaid one past `expiresAt` left out, each with what was refunded (its
 * succeeded refunds and the wallet part given back, as the orders export counts it).
 */
@Injectable()
export class ListAdhaOrdersUseCase {
  constructor(
    @Inject(ADHA_ORDER_REPOSITORY)
    private readonly orders: Pick<AdhaOrderRepository, 'list'>,
    @Inject(ORDER_REFUND_TOTALS) private readonly refunds: OrderRefundTotals,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(filter: AdhaOrderFilter): Promise<AdhaOrder[]> {
    const orders = await this.orders.list(filter, this.clock.now());
    if (orders.length === 0) return [];
    const refunded = await this.refunds.refundedOf(
      orders.map((order) => order.id),
    );
    return orders.map((order) => ({
      ...order,
      refunded: Money.of(refunded.get(order.id) ?? 0).add(
        order.walletGivenBack,
      ),
    }));
  }
}
