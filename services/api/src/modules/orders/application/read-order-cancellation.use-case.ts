import { Inject, Injectable } from '@nestjs/common';
import type { Order } from '../domain/order.type';
import type { OrderRefund } from '../domain/order-refund.type';
import {
  ORDER_CANCELLATIONS,
  type OrderCancellations,
} from '../domain/ports/order-cancellations.port';

/** An order detail's `canCancel` and `refunds` (`ORDER_CANCELLATIONS`). */
@Injectable()
export class ReadOrderCancellationUseCase {
  constructor(
    @Inject(ORDER_CANCELLATIONS)
    private readonly cancellations: OrderCancellations,
  ) {}

  async execute(
    order: Order,
  ): Promise<{ canCancel: boolean; refunds: OrderRefund[] }> {
    const [canCancel, refunds] = await Promise.all([
      this.cancellations.canCancel(order),
      this.cancellations.refundsOf(order.id),
    ]);
    return { canCancel, refunds };
  }
}
