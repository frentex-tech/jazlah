import { Inject, Injectable } from '@nestjs/common';
import {
  FindOrderUseCase,
  ORDER_REFUND_TOTALS,
  type OrderRefundTotals,
} from '@modules/orders';
import type { OrderRefundShare } from '../domain/order-refund-share.type';
import type { PointsOrderRefunds } from '../domain/ports/points-order-refunds.port';

/** `PointsOrderRefunds` through the orders module: the order's items as earning counts them, and its refund totals. */
@Injectable()
export class OrdersPointsOrderRefunds implements PointsOrderRefunds {
  constructor(
    private readonly orders: FindOrderUseCase,
    @Inject(ORDER_REFUND_TOTALS) private readonly refunds: OrderRefundTotals,
  ) {}

  async shareOf(orderId: string): Promise<OrderRefundShare> {
    const order = await this.orders.execute(orderId);
    const refunded = await this.refunds.refundedOf([orderId]);
    return {
      baseHalalas: order.subtotal
        .subtract(order.discount)
        .subtract(order.pointsDiscount).halalas,
      refundedHalalas: refunded.get(orderId) ?? 0,
    };
  }
}
