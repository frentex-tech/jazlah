import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { ReadCouponStoresUseCase } from '@modules/coupons';
import { FindOrderUseCase } from '@modules/orders';
import type { OrderSale } from '../domain/order-sale.type';
import type { OrderSales } from '../domain/ports/order-sales.port';

/**
 * `OrderSales` on orders' `FindOrderUseCase` and coupons' `ReadCouponStoresUseCase`: the
 * coupon's discount comes off the store's sale only when the coupon is limited to stores
 * (theirs to fund). A coupon deleted since counts as Jazlah's.
 */
@Injectable()
export class OrdersOrderSales implements OrderSales {
  constructor(
    private readonly orders: FindOrderUseCase,
    private readonly coupons: ReadCouponStoresUseCase,
  ) {}

  async saleOf(orderId: string): Promise<OrderSale | null> {
    const order = await this.orders.execute(orderId).catch((error: unknown) => {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND)
        return null;
      throw error;
    });
    if (order === null) return null;
    const stores =
      order.couponCode === null
        ? null
        : await this.coupons.execute(order.couponCode);
    const storeFunded = stores !== null && stores.length > 0;
    return {
      orderId: order.id,
      orderNumber: order.number,
      vendorId: order.vendorId,
      status: order.status,
      commissionBasisPoints: order.commissionBasisPoints,
      itemsGross: storeFunded
        ? order.subtotal.subtract(order.discount)
        : order.subtotal,
    };
  }
}
