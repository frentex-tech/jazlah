import { Inject, Injectable } from '@nestjs/common';
import type { Order } from '../domain/order.type';
import {
  ORDER_OCCASION_WINDOWS,
  type OrderOccasionWindows,
} from '../domain/ports/order-occasion-windows.port';
import type { TimeWindow } from '../domain/time-window.type';

/**
 * The event window of an occasion order that stores none (a pickup one:
 * orders_fulfilment_check), from its request (#122); null for any other order, which
 * answers its stored window.
 */
@Injectable()
export class ReadOrderOccasionWindowUseCase {
  constructor(
    @Inject(ORDER_OCCASION_WINDOWS)
    private readonly windows: OrderOccasionWindows,
  ) {}

  execute(
    order: Pick<Order, 'occasionRequestId' | 'window'>,
  ): Promise<TimeWindow | null> {
    return order.occasionRequestId === null || order.window !== null
      ? Promise.resolve(null)
      : this.windows.windowOf(order.occasionRequestId);
  }
}
