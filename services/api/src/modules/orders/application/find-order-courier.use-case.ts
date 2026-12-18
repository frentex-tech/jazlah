import { Inject, Injectable, Optional } from '@nestjs/common';
import type { OrderCourier } from '../domain/order-courier.type';
import {
  ORDER_COURIER_READER,
  type OrderCourierReader,
} from '../domain/ports/order-courier-reader.port';

/**
 * The courier of an order, for its detail in every app (`courier` of OrderResponseDto):
 * the manual courier recorded on its shipment (delivery module), or null. Null too when
 * no delivery module is bound (a test app without it). The caller has found the order.
 */
@Injectable()
export class FindOrderCourierUseCase {
  constructor(
    @Optional()
    @Inject(ORDER_COURIER_READER)
    private readonly couriers?: OrderCourierReader,
  ) {}

  async execute(orderId: string): Promise<OrderCourier | null> {
    return this.couriers === undefined
      ? null
      : this.couriers.courierOf(orderId);
  }
}
