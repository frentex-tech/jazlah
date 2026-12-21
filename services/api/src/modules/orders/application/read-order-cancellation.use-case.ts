import { Inject, Injectable } from '@nestjs/common';
import type { Order } from '../domain/order.type';
import type { OrderRefund } from '../domain/order-refund.type';
import type { OrderRefundable } from '../domain/order-refundable.type';
import {
  ORDER_CANCELLATIONS,
  type OrderCancellations,
} from '../domain/ports/order-cancellations.port';

/** An order detail's `canCancel` for this actor, `refunds` and what is still refundable (`ORDER_CANCELLATIONS`). */
@Injectable()
export class ReadOrderCancellationUseCase {
  constructor(
    @Inject(ORDER_CANCELLATIONS)
    private readonly cancellations: OrderCancellations,
  ) {}

  async execute(
    order: Order,
    actor: 'customer' | 'admin',
  ): Promise<{
    canCancel: boolean;
    refunds: OrderRefund[];
    refundable: OrderRefundable;
  }> {
    const [canCancel, refunds, refundable] = await Promise.all([
      this.cancellations.canCancel(order, actor),
      this.cancellations.refundsOf(order.id),
      this.cancellations.refundableOf(order),
    ]);
    return { canCancel, refunds, refundable };
  }
}
