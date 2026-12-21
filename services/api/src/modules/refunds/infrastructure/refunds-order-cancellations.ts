import { Inject, Injectable } from '@nestjs/common';
import {
  canCancelWithRefund,
  type Order,
  type OrderCancellations,
  type OrderRefund,
  type OrderRefundable,
} from '@modules/orders';
import { FeatureFlagsService } from '@modules/settings';
import { ListOrderRefundsUseCase } from '../application/list-order-refunds.use-case';
import { ReadRefundableUseCase } from '../application/read-refundable.use-case';

/** The orders module's `OrderCancellations` on this module's refunds, what is refundable and the `cancellation` flag. */
@Injectable()
export class RefundsOrderCancellations implements OrderCancellations {
  constructor(
    @Inject(ListOrderRefundsUseCase)
    private readonly refunds: Pick<ListOrderRefundsUseCase, 'execute'>,
    private readonly flags: FeatureFlagsService,
    @Inject(ReadRefundableUseCase)
    private readonly refundable: Pick<ReadRefundableUseCase, 'execute'>,
  ) {}

  async canCancel(order: Order, actor: 'customer' | 'admin'): Promise<boolean> {
    return (
      canCancelWithRefund(order, actor) &&
      (await this.flags.isEnabled('cancellation'))
    );
  }

  refundsOf(orderId: string): Promise<OrderRefund[]> {
    return this.refunds.execute(orderId);
  }

  async refundPendingAmong(orders: readonly Order[]): Promise<string[]> {
    const left = await Promise.all(
      orders.map(async (order) => ({
        id: order.id,
        refundable: (await this.refundable.execute(order)).total,
      })),
    );
    return left
      .filter(({ refundable }) => refundable.halalas > 0)
      .map(({ id }) => id);
  }

  async refundableOf(order: Order): Promise<OrderRefundable> {
    const { total, card } = await this.refundable.execute(order);
    return { total, card };
  }
}
